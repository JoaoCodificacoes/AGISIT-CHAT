import {
    Injectable,
    Inject,
    OnModuleInit,
    Logger,
    HttpStatus
} from '@nestjs/common';
import { RpcException, ClientProxy } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import { firstValueFrom } from 'rxjs';
import { createClient, RedisClientType } from "redis";
import { CONFIG } from "./config";
import {UserDto} from "@common/dtos/user.dto";
import {CreateGroupDto} from "@common/dtos/create-group.dto";
import {forEachResolvedProjectReference} from "ts-loader/dist/instances";
import {RedisPendingNotificationsRepository} from "@common/redis/redis.redisPendingNotificationsRepository";



@Injectable()
export class GroupsService implements OnModuleInit {
    private readonly logger = new Logger(GroupsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        private readonly redisPendingNotificationsRepository: RedisPendingNotificationsRepository,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy, // For publishing events
    ) { }

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[GROUPS_SERVICE] Connected to Redis');
    }

    private async getUsersByIds(userIds: number[]): Promise<UserDto[]> {
        this.logger.debug(`[getUsersByIds] Requesting user data for IDs: [${userIds.join(', ')}]`);

        const users: UserDto[] = [];

        for (const id of userIds) {
            const user = await firstValueFrom(
                this.redisService.send({ cmd: 'users:find_user_by_id' }, { id })
            );

            if (!user) {
                this.logger.error(`[getUsersByIds] User ID ${id} not found.`);
                throw new RpcException({
                    message: 'One or more users not found.',
                    statusCode: HttpStatus.NOT_FOUND,
                });
            }

            users.push(user);
        }

        this.logger.debug(`[getUsersByIds] Successfully retrieved ${users.length} users.`);
        return users;
    }



    async createGroup(data: CreateGroupDto) {
        const { creatorId, name, memberIds } = data;
        this.logger.log(`[createGroup] Attempting to create group "${name}". Creator ID: ${creatorId}, Member IDs: [${memberIds.join(', ')}]`);

        const initialMembers = Array.from(new Set([creatorId, ...memberIds]));

        const foundUsers = await this.getUsersByIds(initialMembers);
        if (foundUsers.length !== initialMembers.length) {
            this.logger.warn(`[createGroup] Group creation rejected: One or more member IDs are invalid.`);
            throw new RpcException({
                message: 'One or more members could not be found.',
                statusCode: HttpStatus.BAD_REQUEST,
            });
        }

        if (initialMembers.length < 2) {
            this.logger.warn(`[createGroup] Group creation rejected: insufficient unique members (${initialMembers.length}).`);
            throw new RpcException({
                message: 'A group must have at least two unique members.',
                statusCode: HttpStatus.BAD_REQUEST,
            });
        }

        try {
            const group = await this.prisma.group.create({
                data: {
                    name: name,
                    creatorId: creatorId,
                    members: {
                        createMany: {
                            data: initialMembers.map(userId => ({
                                userId,
                                role: userId === creatorId ? 'OWNER' : 'MEMBER'
                            })),
                        },
                    },
                },
                include: { members: true },
            });

            this.logger.log(`[createGroup] Group created successfully. ID: ${group.id}, Name: "${group.name}".`);

            await this.publishToRedis('groups:new', {
                id: group.id,
                name: group.name,
                creatorId: group.creatorId,
                members: group.members,
                createdAt: group.createdAt,
                updatedAt: group.updatedAt,
            });

            group.members
                .filter(member => member.userId !== group.creatorId)
                .forEach(member => {
                    this.redisPendingNotificationsRepository.addGroupNotification(member.userId, group.id);
                });

            return group;

        } catch (e: any) {
            this.logger.error('[createGroup] Database error during group creation:', e);
            throw new RpcException({
                message: 'Failed to create group.',
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }
    }

    async listGroups(userId: number) {
        this.logger.log(`[listGroups] Fetching groups for User ID: ${userId}.`);

        const memberships = await this.prisma.groupMember.findMany({
            where: { userId },
            select: {
                group: {
                    select: {
                        id: true,
                        name: true,
                        creatorId: true,
                        createdAt: true,
                        updatedAt: true,
                    }
                }
            },
            orderBy: { group: { updatedAt: 'desc' } }
        });

        const groups = memberships.map(m => m.group);
        this.logger.log(`[listGroups] Found ${groups.length} groups for User ID: ${userId}.`);

        return groups;
    }

    async getMembership(groupId: number, userId: number) {
        this.logger.debug(`[getMembership] Checking membership for User ID ${userId} in Group ID ${groupId}.`);

        const membership = await this.prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
            select: { userId: true, groupId: true, role: true, joinedAt: true },
        });

        if (!membership) {
            this.logger.warn(`[getMembership] Membership not found. Group ID ${groupId}, User ID ${userId}.`);
            throw new RpcException({
                message: 'User is not a member of this group.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }
        this.logger.debug(`[getMembership] User ${userId} is a member of group ${groupId} with role: ${membership.role}.`);
        return membership;
    }

    async getMembershipList(groupId: number) {
        this.logger.log(`[getMembershipList] Fetching all members for Group ID ${groupId}.`);

        const members = await this.prisma.groupMember.findMany({
            where: { groupId },
            select: { userId: true },
        });

        if (!members || members.length === 0) {
            this.logger.warn(`[getMembershipList] Group ID ${groupId} not found or has no members.`);
            throw new RpcException({
                message: 'Group not found or has no members',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        this.logger.log(`[getMembershipList] Found ${members.length} members for Group ID ${groupId}.`);
        return members;
    }


    async leaveGroup(groupId: number, userId: number) {
        this.logger.log(`[leaveGroup] User ID ${userId} attempting to leave Group ID ${groupId}.`);

        // getMembership handles the initial check and FORBIDDEN RpcException
        await this.getMembership(groupId, userId);

        // Perform the deletion
        await this.prisma.groupMember.delete({
            where: { groupId_userId: { groupId, userId } },
        });
        this.logger.debug(`[leaveGroup] User ID ${userId} membership deleted from Group ID ${groupId}.`);


        const remainingMembers = await this.prisma.groupMember.count({
            where: { groupId },
        });
        this.logger.debug(`[leaveGroup] Remaining member count for Group ID ${groupId}: ${remainingMembers}.`);


        if (remainingMembers === 0) {
            await this.prisma.group.delete({
                where: { id: groupId },
            });
            this.logger.log(`[leaveGroup] Group ID ${groupId} deleted as it has no remaining members.`);

            await this.publishToRedis('groups:deleted', { groupId });
            return { success: true, groupDeleted: true };
        } else {
            await this.publishToRedis('groups:member_left', { groupId, userId });
            return { success: true, groupDeleted: false };
        }
    }

    async removeMember(groupId: number, userId: number, removerId: number) {
        this.logger.log(`[removeMember] User ID ${removerId} attempting to remove User ID ${userId} from Group ID ${groupId}.`);

        const remover = await this.getMembership(groupId, removerId);
        if (remover.role !== 'OWNER') {
            this.logger.warn(`[removeMember] Remover ID ${removerId} failed role check (Role: ${remover.role}). Must be OWNER.`);
            throw new RpcException({
                message: 'Only owners can remove members.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        // Check if the user to be removed is actually a member (optional, but good practice)
        try {
            await this.getMembership(groupId, userId);
        } catch(e) {
            this.logger.warn(`[removeMember] Target User ID ${userId} is not a member of Group ID ${groupId}. Skipping removal.`);
            // It's benign if they're already gone, so we return success.
            return { success: true };
        }

        await this.prisma.groupMember.delete({
            where: { groupId_userId: { groupId, userId } },
        });

        this.logger.log(`[removeMember] User ID ${userId} successfully removed from Group ID ${groupId} by ${removerId}.`);

        await this.publishToRedis('groups:member_removed', { groupId, userId });
        return { success: true };
    }

    async addMember(groupId: number, userIds: number[], adderId: number) {
        this.logger.log(`[addMember] User ID ${adderId} attempting to add ${userIds.length} members to Group ID ${groupId}. Target IDs: [${userIds.join(', ')}]`);

        const adderMembership = await this.getMembership(groupId, adderId);
        if (adderMembership.role !== 'OWNER') {
            this.logger.warn(`[addMember] Adder ID ${adderId} failed role check (Role: ${adderMembership.role}). Must be OWNER.`);
            throw new RpcException({
                message: 'Only owners can add members.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        // This validates all IDs exist in the User service
        const users = await this.getUsersByIds(userIds);
        this.logger.debug(`[addMember] Verified ${users.length} user IDs exist.`);

        const dataToCreate = users.map(user => ({
            groupId,
            userId: user.id,
            role: 'MEMBER'
        }));

        const result = await this.prisma.groupMember.createMany({
            data: dataToCreate,
            skipDuplicates: true
        });

        this.logger.log(`[addMember] Successfully added ${result.count} new members to Group ID ${groupId}.`);

        if (result.count > 0) {
            const addedUserIds = dataToCreate.map(d => d.userId);
            await this.publishToRedis('groups:members_added', {
                groupId,
                userIds: addedUserIds
            });
            return { success: true, addedUserIds: addedUserIds };
        }

        // If count is 0, it means all users were already members
        return { success: true, addedUserIds: [], message: 'All specified users were already members.' };
    }

    async getGroupName(groupId: number): Promise<string> {
        this.logger.debug(`[getGroupNameById] Get group name of group with ID ${groupId}.`);
        const group = await this.prisma.group.findUnique({
            where: { id: groupId },
            select: { name: true },
        });
        if (!group) {
            this.logger.warn(`[getGroupNameById] Group not found for ID ${groupId}.`);
            throw new RpcException({
                message: 'Group not found.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        return group.name;
    }

    private async publishToRedis<T>(
        channel: string,
        content: T
    ): Promise<void> {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log(`[REDIS_PUB] Publishing event to channel: ${channel} with content: ${JSON.stringify(content)}`);
            await this.redisClient.publish(channel, JSON.stringify(content));
        } else {
            this.logger.warn(`[REDIS_PUB] Cannot publish to channel ${channel}. Redis client is not available.`);
        }
    }
}