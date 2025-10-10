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



@Injectable()
export class GroupsService implements OnModuleInit {
    private readonly logger = new Logger(GroupsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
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
        const users = await firstValueFrom(
            this.redisService.send({ cmd: 'users:find_users_by_ids' }, { ids: userIds }),
        );
        // Basic validation: ensure all requested users were found
        if (!users || users.length !== userIds.length) {
            this.logger.error(`Failed to retrieve all users for IDs: ${userIds}`);
            throw new RpcException({
                message: 'One or more users not found.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        return users;
    }


    async createGroup(creatorId: number, data: CreateGroupDto) {
        const initialMembers = Array.from(new Set([creatorId, ...data.memberIds]));
        await this.getUsersByIds(initialMembers);

        if (initialMembers.length < 2) {
            throw new RpcException({
                message: 'A group must have at least two unique members.',
                statusCode: HttpStatus.BAD_REQUEST,
            });
        }

        try {
            const group = await this.prisma.group.create({
                data: {
                    name: data.name,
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


            await this.publishToRedis('groups:new', {
                groupId: group.id,
                groupName: group.name,
                memberIds: initialMembers,
            });

            return group;

        } catch (e: any) {
            this.logger.error('Database error during group creation:', e);
            throw new RpcException({
                message: 'Failed to create group.',
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }
    }

    async listGroups(userId: number) {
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


        return memberships.map(m => m.group);
    }

    async getMembership(groupId: number, userId: number) {

        const membership = await this.prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
            select: { userId: true, groupId: true, role: true, joinedAt: true },
        });

        if (!membership) {
            throw new RpcException({
                message: 'User is not a member of this group.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }
        return membership;
    }

    async getMembershipList(groupId: number) {
        const members = await this.prisma.groupMember.findMany({
            where: { groupId },
            select: { userId: true },
        });

        if (!members || members.length === 0) {
            throw new RpcException({
                message: 'Group not found or has no members',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        return members;
    }


    async leaveGroup(groupId: number, userId: number) {
        const membership = await this.getMembership(groupId, userId);
        if (!membership) {
            throw new RpcException({
                message: 'User is not a member of this group.',
                statusCode: HttpStatus.BAD_REQUEST,
            });
        }

        await this.prisma.groupMember.delete({
            where: { groupId_userId: { groupId, userId } },
        });

        const remainingMembers = await this.prisma.groupMember.count({
            where: { groupId },
        });

        if (remainingMembers === 0) {
            await this.prisma.group.delete({
                where: { id: groupId },
            });

            await this.publishToRedis('groups:deleted', { groupId });
            return { success: true, groupDeleted: true };
        } else {
            await this.publishToRedis('groups:member_left', { groupId, userId });
            return { success: true, groupDeleted: false };
        }
    }

    async removeMember(groupId: number, userId: number, removerId: number) {

        const remover = await this.getMembership(groupId, removerId);
        if (remover.role !== 'OWNER') {
            throw new RpcException({
                message: 'Only owners can remove members.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        await this.prisma.groupMember.delete({
            where: { groupId_userId: { groupId, userId } },
        });
        await this.publishToRedis('groups:member_removed', { groupId, userId });
        return { success: true };
    }

    async addMember(groupId: number, userIds: number[], adderId: number) {
        const adderMembership = await this.getMembership(groupId, adderId);
        if (adderMembership.role !== 'OWNER') {
            throw new RpcException({
                message: 'Only owners can add members.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        const users = await this.getUsersByIds(userIds);

        const dataToCreate = users.map(user => ({
            groupId,
            userId: user.id,
            role: 'MEMBER'
        }));

        await this.prisma.groupMember.createMany({ data: dataToCreate });

        await this.publishToRedis('groups:members_added', {
            groupId,
            userIds: userIds
        });

        return { success: true, addedUserIds: userIds };
    }

    private async publishToRedis<T>(
        channel: string,
        content: T
    ): Promise<void> {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log(`[REDIS] Publishing to channel: ${channel}`);
            await this.redisClient.publish(channel, JSON.stringify(content));
        }
    }
}