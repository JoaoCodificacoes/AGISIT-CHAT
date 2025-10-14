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
import { CreateGroupDto } from '@common/dtos/create-group.dto';
import { Group, GroupMember} from '@prisma-groups/client';

@Injectable()
export class GroupsService implements OnModuleInit {
    private readonly logger = new Logger(GroupsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
    ) {}

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[GROUPS_SERVICE] Connected to Redis');
    }



    async createGroup(data: CreateGroupDto): Promise<Group> {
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

        return group;
    }

    async listGroups(userId: number): Promise<Group[]> {
        this.logger.log(`[listGroups] Fetching groups for User ID: ${userId}.`);
        const memberships = await this.prisma.groupMember.findMany({
            where: { userId },
            include: { group: true },
            orderBy: { group: { updatedAt: 'desc' } },
        });

        return memberships.map((m) => m.group);
    }

    async getMembership(groupId: number, userId: number): Promise<GroupMember> {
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
        return membership;
    }

    async getMembershipList(groupId: number): Promise<{ userId: number }[]> {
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
        return members;
    }

    async leaveGroup(groupId: number, userId: number) {
        this.logger.log(`[leaveGroup] User ${userId} attempting to leave Group ${groupId}.`);

        return this.prisma.$transaction(async (tx) => {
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
            this.logger.debug(`[leaveGroup] User ${userId} membership deleted from Group ${groupId}.`);

            const remainingCount = await tx.groupMember.count({ where: { groupId } });

            if (remainingCount === 0) {
                await tx.group.delete({ where: { id: groupId } });
                this.logger.log(`[leaveGroup] Group ${groupId} deleted as it was empty.`);
                await this._publishToRedis('groups:deleted', { groupId });
                return { success: true, groupDeleted: true };
            } else {
                await this._publishToRedis('groups:member_left', { groupId, userId });
                return { success: true, groupDeleted: false };
            }
        });
    }

    async removeMember(groupId: number, userId: number, removerId: number) {
        this.logger.log(`[removeMember] User ${removerId} removing User ${userId} from Group ${groupId}.`);
        await this._ensureUserIsOwner(groupId, removerId);

        const { count } = await this.prisma.groupMember.deleteMany({
            where: { groupId, userId },
        });

        if (count > 0) {
            this.logger.log(`[removeMember] User ${userId} removed from Group ${groupId}.`);
            await this._publishToRedis('groups:member_removed', { groupId, userId });
        } else {
            this.logger.warn(`[removeMember] Target User ${userId} was not a member of Group ${groupId}. No action taken.`);
        }

        return { success: true };
    }

    async addMember(groupId: number, userIds: number[], adderId: number) {
        this.logger.log(`[addMember] User ${adderId} adding members to Group ${groupId}.`);
        await this._ensureUserIsOwner(groupId, adderId);

        const usersToAdd = await this._getUsersByIdsBatch(userIds);
        if (usersToAdd.length === 0) {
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

        return { success: true, addedCount: count };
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


    private async _getUsersByIdsBatch(userIds: number[]): Promise<UserDto[]> {
        if (!userIds || userIds.length === 0) return [];
        this.logger.debug(`[getUsersByIdsBatch] Requesting user data for ${userIds.length} IDs.`);

        const uniqueIds = [...new Set(userIds)];


        const users: UserDto[] = await firstValueFrom(
            this.redisService.send({ cmd: 'users:find_many_by_ids' }, { ids: uniqueIds })
        );

        if (!users || users.length !== uniqueIds.length) {
            this.logger.error(`[getUsersByIdsBatch] Mismatch in user lookup. Requested ${uniqueIds.length}, found ${users?.length || 0}.`);
            throw new RpcException({
                message: 'One or more users not found.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        return users;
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