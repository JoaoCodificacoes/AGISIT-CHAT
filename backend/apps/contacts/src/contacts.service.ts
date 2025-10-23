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
import {ContactsMetricsService} from "./contacts.metrics.service";
import {RedisPendingNotificationsRepository} from "@common/redis/redis.redisPendingNotificationsRepository";


@Injectable()
export class ContactsService implements OnModuleInit {
    private readonly logger = new Logger(ContactsService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: any,
        private readonly metrics: ContactsMetricsService,
        private readonly redisPendingNotificationsRepository: RedisPendingNotificationsRepository,
) { }

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[CONTACTS_SERVICE] Connected to Redis');
    }

    private async getUserByUserId(userId: number): Promise<UserDto | null> {
        const stopGetUserByIdTimer = this.metrics.getUserByIdDurationSeconds.startTimer({ status: 'failure' });

        try {
            const result = await firstValueFrom(
                this.redisService.send({ cmd: 'users:find_user_by_id' }, { id: userId }),
            ) as UserDto | null;

            stopGetUserByIdTimer({ status: 'success' });
            this.metrics.recordGetUserById('success');
            return result;
        }
        catch (error) {
            stopGetUserByIdTimer();
            this.metrics.recordGetUserById('failure');
            throw error;
        }

    }

    private async getUserByEmail(email: string): Promise<UserDto| null > {
        const stopGetUserByEmailTimer = this.metrics.getUserByEmailDurationSeconds.startTimer({ status: 'failure' });

        try {
            const result = await firstValueFrom(
                this.redisService.send({ cmd: 'users:find_user_by_email' }, { email }),
            ) as UserDto | null;

            stopGetUserByEmailTimer({ status: 'success' });
            this.metrics.recordGetUserByEmail('success');
            return result;
        }
        catch (error) {
            stopGetUserByEmailTimer();
            this.metrics.recordGetUserByEmail('failure');
            throw error;
        }
    }

    async list(userId: number) {
        const stopListContactsTimer = this.metrics.listContactsDurationSeconds.startTimer({ status: 'failure' });
        try {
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
                        this.metrics.recordListContacts('failure_to_retrieve_email');
                        stopListContactsTimer();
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

            this.metrics.recordListContacts('success');
            stopListContactsTimer({ status: 'success' });
            return enriched;
        } catch (e) {
            this.metrics.recordListContacts('failure');
            stopListContactsTimer();
            throw e;
        }
    }


    async add(userId: number, email: string) {
        const targetUser = await this.getUserByEmail(email);
        const user = await this.getUserByUserId(userId);

        const stopAddContactTimer = this.metrics.addContactDurationSeconds.startTimer({status: 'failure'});

        if (!targetUser) {
            this.logger.warn(`Add contact failed: Target email ${email} not registered.`);
            this.metrics.recordAddContact('email_not_registered');
            stopAddContactTimer();
            throw new RpcException({
                message: 'Target email is not registered',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (!user) {
            this.logger.error(`Add contact failed: Source user ID ${userId} not found.`);
            this.metrics.recordAddContact('user_not_found');
            stopAddContactTimer();
            throw new RpcException({
                message: 'User not found',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (targetUser.id === userId) {
            this.logger.warn(`Add contact failed: User attempted to add self.`);
            this.metrics.recordAddContact('target_is_the_same_as_user')
            stopAddContactTimer();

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
                this.metrics.recordAddContact('failure');
                stopAddContactTimer();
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
                this.logger.error('Contact not found after creation');
                this.metrics.recordAddContact('failure');
                stopAddContactTimer();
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

        await this.redisPendingNotificationsRepository.addContactNotification(targetUser.id, contactID);

        this.metrics.recordAddContact('success');
        stopAddContactTimer({status: 'success'});

        return newContactForSender;
    }


    async remove(userId: number, contactId: number) {
        const stopRemoveContactTimer = this.metrics.removeContactDurationSeconds.startTimer({ status: 'failure' });
        this.logger.log(`User ${userId} attempting to Remove contact ${contactId}`);


        const contact = await this.prisma.contact.findUnique({
            where: { id: contactId },
        });

        if (!contact) {
            this.logger.warn(`Remove contact failed: Contact ID ${contactId} not found.`);
            this.metrics.recordRemoveContact('not_found_or_unauthorized');
            stopRemoveContactTimer();
            throw new RpcException({
                message: 'Contact not found',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }


        if (contact.userAId !== userId && contact.userBId !== userId) {
            this.logger.error(`Remove contact failed: User ${userId} does not own contact ${contactId}.`);
            this.metrics.recordRemoveContact('not_found_or_unauthorized');
            stopRemoveContactTimer();
            throw new RpcException({
                message: 'You do not have permission to Remove this contact',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        // Store in a constant the email before deleting the contact from de DB
        const otherUserId = contact.userAId === userId ? contact.userBId : contact.userAId;
        let myEmail: string | null | undefined;
        try {
            myEmail = await this.getContactOtherEmail(contactId, otherUserId);
        } catch (e) {
            myEmail = undefined;
        }

        try {
            await this.prisma.contact.delete({
                where: { id: contactId },
            });
        } catch (e: any) {
            this.logger.error(`Unhandled database error during remove contact for contact ID ${contactId}:`, e);
            this.metrics.recordRemoveContact('not_found_or_unauthorized');
            stopRemoveContactTimer();
            throw new RpcException({
                message: e.message || 'Database operation failed',
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }

        await this.publishToRedis('contacts:remove', {
            contactId: contactId,
            userId1: userId,
            userId2: otherUserId,
        });

        await this.redisPendingNotificationsRepository.addDeletedContactNotification(otherUserId, contactId, myEmail);

        this.metrics.recordRemoveContact('success');
        stopRemoveContactTimer({ status: 'success' });

        this.logger.log(`Successfully removed contact ${contactId} between users ${contact.userAId} and ${contact.userBId}`);

        return { success: true, removedContactId: contactId };
    }

    // TODO why this doesn't have any metrics?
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
        const stopResolveUserIdsTimer = this.metrics.resolveUserIdsDurationSeconds.startTimer({ status: 'failure' });
        if (!contactIds || contactIds.length === 0) {
            this.metrics.recordResolveUserIds('success');
            stopResolveUserIdsTimer({ status: 'success' });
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

        this.metrics.recordResolveUserIds('success');
        stopResolveUserIdsTimer({ status: 'success' });
        return resolvedIds;
    }

    async getContactOtherEmail(contactId: number, userId: number): Promise<string> {
        const stopGetContactOtherEmailTimer = this.metrics.getContactOtherEmailDurationSeconds.startTimer({ status: 'failure' });
        const contact = await this.prisma.contact.findUnique({
            where: { id: contactId },
            select: { userAId: true, userBId: true },
        });

        if (!contact) {
            this.metrics.recordGetContactOtherEmail('not_found_or_unauthorized');
            stopGetContactOtherEmailTimer();
            throw new RpcException('Contact not found');
        }

        const targetUserId = contact.userAId === userId ? contact.userBId : contact.userAId;
        const targetUser = await this.getUserByUserId(targetUserId);

        if (!targetUser) {
            this.metrics.recordGetContactOtherEmail('not_found_or_unauthorized');
            stopGetContactOtherEmailTimer();
            throw new RpcException('User not found');
        }

        this.metrics.recordGetContactOtherEmail('success');
        stopGetContactOtherEmailTimer({ status: 'success' });
        return targetUser.email;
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