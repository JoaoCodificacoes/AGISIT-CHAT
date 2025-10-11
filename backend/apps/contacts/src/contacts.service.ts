import {
    ConflictException,
    Inject,
    Injectable,
    Logger, // Add Logger for better debugging
    NotFoundException,
    OnModuleInit,
    HttpStatus // Import HttpStatus for status codes
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import { firstValueFrom } from "rxjs";
import { UserDto } from "@common/dtos/user.dto";
import { createClient, RedisClientType } from "redis";
import { CONFIG } from "./config";


@Injectable()
export class ContactsService implements OnModuleInit {
    private readonly logger = new Logger(ContactsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: any,
    ) { }

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[CONTACTS_SERVICE] Connected to Redis');
    }

    private async getUserByUserId(userId: number): Promise<UserDto | null> {
        return firstValueFrom(
            this.redisService.send({ cmd: 'users:find_user_by_id' }, { id: userId }),
        );
    }

    private async getUserByEmail(email: string): Promise<UserDto| null > {
        return firstValueFrom(
            this.redisService.send({ cmd: 'users:find_user_by_email' }, { email }),
        );
    }

    async list(userId: number) {
        const pairs = await this.prisma.contact.findMany({
            where: { OR: [{ userAId: userId }, { userBId: userId }] },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true,
                userAId: true,
                userBId: true,
            },
        });

        // Enrich with emails from Users service
        const enriched = await Promise.all(
            pairs.map(async (p) => {
                const otherId = p.userAId === userId ? p.userBId : p.userAId;
                const otherUser = await this.getUserByUserId(otherId);

                if (!otherUser) {
                    this.logger.error(`User service failed to find user ID: ${otherId}`);
                    throw new RpcException({
                        message: `User with ID ${otherId} not found.`,
                        statusCode: HttpStatus.NOT_FOUND,
                    });
                }

                return {
                    id: p.id,
                    email: otherUser.email,
                    createdAt: p.createdAt,
                };
            }),
        );

        return enriched;
    }

    async add(userId: number, email: string) {
        const targetUser = await this.getUserByEmail(email);
        const user = await this.getUserByUserId(userId);

        if (!targetUser) {
            this.logger.warn(`Add contact failed: Target email ${email} not registered.`);
            throw new RpcException({
                message: 'Target email is not registered',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (!user) {
            this.logger.error(`Add contact failed: Source user ID ${userId} not found.`);
            throw new RpcException({
                message: 'User not found',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (targetUser.id === userId) {
            this.logger.warn(`Add contact failed: User attempted to add self.`);

            throw new RpcException({
                message: 'Cannot add yourself as a contact',
                statusCode: HttpStatus.CONFLICT,
            });
        }

        const a = Math.min(userId, targetUser.id);
        const b = Math.max(userId, targetUser.id);

        let contactID;
        let contactCreatedAt;

        try {
            const c = await this.prisma.contact.create({
                data: { userAId: a, userBId: b },
                select: { id: true, createdAt: true, userAId: true, userBId: true },
            });

            contactID = c.id;
            contactCreatedAt = c.createdAt;

        } catch (e: any) {
            if (e?.code !== 'P2002') {
                this.logger.error('Unhandled database error during add contact:', e);
                throw new RpcException({
                    message: e.message || 'Database operation failed',
                    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                });
            }

            this.logger.warn(`Add contact failed: Contact already exists.`);

            const existing = await this.prisma.contact.findFirst({
                where: {userAId: a, userBId: b},
                select: {id: true, createdAt: true, userAId: true, userBId: true},
            });

            if (!existing) {
                throw new Error('Contact not found after creation');
            }

            contactID = existing.id;
            contactCreatedAt = existing.createdAt;

        }

        const newContactForSender = {
            id: contactID,
            email: targetUser.email,
            createdAt: contactCreatedAt,
        }

        const newContactForTarget = {
            id: contactID,
            email: user.email,
            createdAt: contactCreatedAt,
        };

        await this.publishToRedis('contacts:new', {
            newContactForTarget: newContactForTarget,
            targetUserId: targetUser.id,
            newContactForSender: newContactForSender,
            senderUserId: user.id
        });

        return newContactForSender;
    }


    async remove(userId: number, contactId: number) {
        const contact = await this.prisma.contact.findUnique({
            where: { id: contactId },
            select: { id: true, userAId: true, userBId: true },
        });

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            this.logger.warn(`Remove contact failed: ID ${contactId} not found or not owned by ${userId}.`);

            throw new RpcException({
                message: 'Contact not found or not owned by the user',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        await this.prisma.contact.delete({ where: { id: contactId } });

        return { message: 'Contact deleted successfully' };
    }

    async findById(id: number) {
        return this.prisma.contact.findUnique({
            where: { id },
            select: {
                id: true,
                createdAt: true,
                userAId: true,
                userBId: true,
            },
        });
    }

    async resolveContactIdsToUserIds(
        requestingUserId: number,
        contactIds: number[],
    ): Promise<number[]> {
        if (!contactIds || contactIds.length === 0) {
            return [];
        }

        this.logger.log(`Resolving contact IDs: [${contactIds.join(', ')}] for user ${requestingUserId}`);

        const contacts = await this.prisma.contact.findMany({
            where: {

                id: { in: contactIds },
                OR: [
                    { userAId: requestingUserId },
                    { userBId: requestingUserId },
                ],
            },
            select: {
                userAId: true,
                userBId: true,
            },
        });


        const userIds = new Set<number>();
        contacts.forEach(contact => {
            const otherUserId = contact.userAId === requestingUserId
                ? contact.userBId
                : contact.userAId;
            userIds.add(otherUserId);
        });

        const resolvedIds = Array.from(userIds);
        this.logger.log(`Resolved to user IDs: [${resolvedIds.join(', ')}]`);


        return resolvedIds;
    }


    private async publishToRedis<T>(
        channel: string,
        content: T
    ): Promise<void> {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log(`[REDIS] Publishing to channel: ${channel}, content:, ${JSON.stringify(content)}`);
            await this.redisClient.publish(channel, JSON.stringify(content));
        }
    }

}