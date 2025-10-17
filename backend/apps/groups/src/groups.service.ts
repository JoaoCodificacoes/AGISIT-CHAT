import {
    Injectable,
    Inject,
    OnModuleInit,
    Logger,
    HttpStatus,
} from '@nestjs/common';
import { RpcException, ClientProxy } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import { firstValueFrom } from 'rxjs';

import { createClient, RedisClientType } from 'redis';
import { CONFIG } from './config';
import { UserDto } from '@common/dtos/user.dto';
import { CreateGroupDto } from '@common/dtos/create-group.dto'
import { forEachResolvedProjectReference } from 'ts-loader/dist/instances';
import { RedisPendingNotificationsRepository } from '@common/redis/redis.redisPendingNotificationsRepository';
import { Group, GroupMember } from '@prisma-groups/client';
import { GroupsMetricsService } from './groups.metrics.service';


@Injectable()
export class GroupsService implements OnModuleInit {
    private readonly logger = new Logger(GroupsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        private readonly redisPendingNotificationsRepository: RedisPendingNotificationsRepository,
        private readonly metrics: GroupsMetricsService,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
    ) { }

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[GROUPS_SERVICE] Connected to Redis');
    }

    async createGroup(data: CreateGroupDto): Promise<Group> {
        const stopTimer = this.metrics.createGroupDurationSeconds.startTimer();

        try {
            const { creatorId, name, memberIds } = data;
            this.logger.log(`[createGroup] User ${creatorId} creating group "${name}"`);

            const uniqueMemberIds = Array.from(new Set([creatorId, ...memberIds]));

            if (uniqueMemberIds.length < 2) {
                throw new RpcException({
                    message: 'A group must have at least two unique members.',
                    statusCode: HttpStatus.BAD_REQUEST,
                });
            }

            await this._getUsersByIdsBatch(uniqueMemberIds);

            const group = await this.prisma.group.create({
                data: {
                    name,
                    creatorId,
                    members: {
                        createMany: {
                            data: uniqueMemberIds.map((userId) => ({
                                userId,
                                role: userId === creatorId ? 'OWNER' : 'MEMBER',
                            })),
                        },
                    },
                },
                include: { members: true },
            });

            this.logger.log(`[createGroup] Group "${group.name}" (ID: ${group.id}) created successfully.`);
            await this._publishToRedis('groups:new', group);

            group.members
                .filter(member => member.userId !== group.creatorId)
                .forEach(member => {
                    this.redisPendingNotificationsRepository.addGroupNotification(member.userId, group.id);
                });

            stopTimer({ status: 'success' });
            this.metrics.recordCreateGroup('success');
            return group;
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordCreateGroup('failure');
            throw e;
        }
    }

    async listGroups(userId: number): Promise<Group[]> {
        const stopTimer = this.metrics.listGroupsDurationSeconds.startTimer();

        try {
            this.logger.log(`[listGroups] Fetching groups for User ID: ${userId}.`);
            const memberships = await this.prisma.groupMember.findMany({
                where: { userId },
                include: { group: true },
                orderBy: { group: { updatedAt: 'desc' } },
            });

            stopTimer({ status: 'success' });
            this.metrics.recordListGroups("success");
            return memberships.map((m) => m.group);
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordListGroups("failure");
            throw e;
        }
    }

    async getMembership(groupId: number, userId: number): Promise<GroupMember> {
        const stopTimer = this.metrics.getMembershipDurationSeconds.startTimer();

        try {
            this.logger.debug(`[getMembership] Checking membership for User ${userId} in Group ${groupId}.`);
            const membership = await this.prisma.groupMember.findUnique({
                where: { groupId_userId: { groupId, userId } },
            });

            if (!membership) {
                throw new RpcException({
                    message: 'User is not a member of this group.',
                    statusCode: HttpStatus.FORBIDDEN,
                });
            }
            stopTimer({ status: 'success' });
            this.metrics.recordGetMembership('success');
            return membership;
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordGetMembership('failure');
            throw e;
        }
    }

    async getMembershipList(groupId: number): Promise<{ userId: number }[]> {
        const stopTimer = this.metrics.getMembershipListDurationSeconds.startTimer();

        try {
            this.logger.log(`[getMembershipList] Fetching all members for Group ID ${groupId}.`);
            const members = await this.prisma.groupMember.findMany({
                where: { groupId },
                select: { userId: true },
            });

            if (members.length === 0) {
                throw new RpcException({
                    message: 'Group not found or has no members',
                    statusCode: HttpStatus.NOT_FOUND,
                });
            }

            stopTimer({ status: 'success' });
            this.metrics.recordGetMembershipList('success');
            return members;
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordGetMembershipList('failure');
            throw e;
        }
    }


    async leaveGroup(groupId: number, userId: number) {
        const stopTimer = this.metrics.leaveGroupDurationSeconds.startTimer();

        try {
            this.logger.log(`[leaveGroup] User ${userId} attempting to leave Group ${groupId}.`);
            const result = await this.prisma.$transaction(async (tx) => {
                const membership = await tx.groupMember.findUnique({
                    where: { groupId_userId: { groupId, userId } },
                });
                if (!membership) {
                    throw new RpcException({
                        message: 'User is not a member of this group.',
                        statusCode: HttpStatus.FORBIDDEN,
                    });
                }
                await tx.groupMember.delete({
                    where: { groupId_userId: { groupId, userId } },
                });
                const remainingCount = await tx.groupMember.count({ where: { groupId } });
                if (remainingCount === 0) {
                    await tx.group.delete({ where: { id: groupId } });
                    await this._publishToRedis('groups:deleted', { groupId });
                    return { success: true, groupDeleted: true };
                } else {
                    await this._publishToRedis('groups:member_left', { groupId, userId });
                    return { success: true, groupDeleted: false };
                }
            });
            stopTimer({ status: 'success' });
            this.metrics.recordLeaveGroup('success');
            return result;
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordLeaveGroup('failure');
            throw e;
        }
    }

    async removeMember(groupId: number, userId: number, removerId: number) {
        const stopTimer = this.metrics.removeMemberDurationSeconds.startTimer();

        try {
            this.logger.log(`[removeMember] User ${removerId} removing User ${userId} from Group ${groupId}.`);
            await this._ensureUserIsOwner(groupId, removerId);

            const { count } = await this.prisma.groupMember.deleteMany({
                where: { groupId, userId },
            });

            if (count > 0) {
                this.logger.log(`[removeMember] User ${userId} removed from Group ${groupId}.`);
                await this._publishToRedis('groups:member_removed', { groupId, userId });
            }
            stopTimer({ status: 'success' });
            this.metrics.recordRemoveMember('success');
            return { success: true };
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordRemoveMember('failure');
            throw e;
        }
    }

    async addMember(groupId: number, userIds: number[], adderId: number) {
        const stopTimer = this.metrics.addMemberDurationSeconds.startTimer();

        try {
            this.logger.log(`[addMember] User ${adderId} adding members to Group ${groupId}.`);
            await this._ensureUserIsOwner(groupId, adderId);

            const usersToAdd = await this._getUsersByIdsBatch(userIds);
            if (usersToAdd.length === 0) {
                stopTimer({ status: 'success' });
                return { success: true, addedCount: 0, message: 'No valid users to add.' };
            }

            const { count } = await this.prisma.groupMember.createMany({
                data: usersToAdd.map(user => ({
                    groupId,
                    userId: user.id,
                    role: 'MEMBER',
                })),
                skipDuplicates: true,
            });

            this.logger.log(`[addMember] Added ${count} new members to Group ${groupId}.`);
            if (count > 0) {
                const addedUserIds = usersToAdd.map(u => u.id);
                await this._publishToRedis('groups:members_added', { groupId, userIds: addedUserIds });
            }

            stopTimer({ status: 'success' });
            this.metrics.recordAddMember('success');
            return { success: true, addedCount: count };
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordAddMember('failure');
            throw e;
        }
    }

    private async _ensureUserIsOwner(groupId: number, userId: number): Promise<void> {
        const membership = await this.getMembership(groupId, userId);
        if (membership.role !== 'OWNER') {
            this.logger.warn(`[Auth] User ${userId} failed OWNER check for Group ${groupId}.`);
            throw new RpcException({
                message: 'Only group owners can perform this action.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }
    }

    async getGroupName(groupId: number): Promise<string> {
        const stopTimer = this.metrics.getGroupNameDurationSeconds.startTimer();

        this.logger.debug(`[getGroupNameById] Get group name of group with ID ${groupId}.`);

        const group = await this.prisma.group.findUnique({
            where: { id: groupId },
            select: { name: true },
        });

        if (!group) {
            this.logger.warn(`[getGroupNameById] Group not found for ID ${groupId}.`);
            stopTimer({ status: 'failure' });
            this.metrics.recordGetGroupName('failure');
            throw new RpcException({
                message: 'Group not found.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        stopTimer({ status: 'success' });
        this.metrics.recordGetGroupName('success');
        return group.name; // TODO probably put in { name: group.name} format, would need adaptations in redispendingnotificationsrepository string format (obtain methods)
    }

    private async _getUsersByIdsBatch(userIds: number[]): Promise<UserDto[]> {
        const stopTimer = this.metrics.validateUsersDurationSeconds.startTimer();

        if (!userIds || userIds.length === 0) {
            stopTimer({ status: 'success' });
            this.metrics.recordValidateUsers('success')
            return [];
        }

        try {
            this.logger.debug(`[getUsersByIdsBatch] Requesting user data for ${userIds.length} IDs.`);
            const uniqueIds = [...new Set(userIds)];
            const users: UserDto[] = await firstValueFrom(
                this.redisService.send({ cmd: 'users:find_many_by_ids' }, { ids: uniqueIds })
            );

            if (!users || users.length !== uniqueIds.length) {
                throw new RpcException({
                    message: 'One or more users not found.',
                    statusCode: HttpStatus.NOT_FOUND,
                });
            }
            stopTimer({ status: 'success' });
            this.metrics.recordValidateUsers('success')
            return users;
        } catch (e) {
            stopTimer({ status: 'failure' });
            this.metrics.recordValidateUsers('failure')
            throw e;
        }
    }

    private async _publishToRedis<T>(channel: string, content: T): Promise<void> {
        if (!this.redisClient?.isReady) {
            this.logger.warn(`[REDIS_PUB] Cannot publish to ${channel}. Client not ready.`);
            return;
        }
        try {
            const payload = JSON.stringify(content);
            await this.redisClient.publish(channel, payload);
            this.logger.log(`[REDIS_PUB] Published to ${channel}.`);
        } catch (error) {
            this.logger.error(`[REDIS_PUB] Failed to publish to ${channel}:`, error);
        }
    }
}