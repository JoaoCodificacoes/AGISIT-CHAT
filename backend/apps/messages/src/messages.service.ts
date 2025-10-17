import {
    Injectable,
    Inject,
    OnModuleInit,
    Logger,
    HttpStatus
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { createClient, RedisClientType } from "redis";
import { CONFIG } from "./config";
import { MessagesMetricsService } from './messages.metrics.service';
import {firstValueFrom} from 'rxjs';
import {PrismaService} from './prisma/prisma.service';
import {CreateMessageDto} from "./dto/create-message.dto";
import {ListMessagesDto} from "./dto/list-messages.dto";
import {RedisPendingNotificationsRepository} from "@common/redis/redis.redisPendingNotificationsRepository";

@Injectable()
export class MessagesService implements OnModuleInit {
    private readonly logger = new Logger(MessagesService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        private readonly redisPendingNotificationsRepository: RedisPendingNotificationsRepository,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
        private readonly metrics: MessagesMetricsService,
    ) { }

    async onModuleInit() {
        this.redisClient = createClient({url: CONFIG.REDIS_URL});
        await this.redisClient.connect();
        this.logger.log('[MESSAGES_SERVICE] Connected to Redis');
    }

    private async validateContact(userId: number, contactId: number) {
        const stopTimer = this.metrics.validateContactDurationSeconds.startTimer({ status: 'failure' });

        const contact = await firstValueFrom(
            this.redisService.send({cmd: 'contacts:find_contact_by_id'}, {id: contactId})
        );

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            stopTimer();
            this.metrics.recordValidateContact('failure');
            throw new RpcException({
                message: 'Contact not found or does not belong to the user.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        stopTimer({ status: 'success' });
        this.metrics.recordValidateContact('success');
        return contact;

    }

    private async validateGroupMembership(userId: number, groupId: number) {
        const stopTimer = this.metrics.validateGroupMembershipDurationSeconds.startTimer({ status: 'failure' });

        const membership = await firstValueFrom(
            this.redisService.send({cmd: 'groups:get_membership'}, {groupId, userId})
        ).catch(() => null);

        if (!membership) {
            stopTimer();
            this.metrics.recordValidateGroupMembership('failure');
            throw new RpcException({
                message: 'User is not a member of this group.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        stopTimer({ status: 'success' });
        this.metrics.recordValidateGroupMembership('success');
        return membership;
    }


    async create(data: CreateMessageDto) {
        const stopTimer = this.metrics.sendMessageDurationSeconds.startTimer({ status: 'failure' });
        const {userId, contactId, groupId, content} = data;

        if (contactId && groupId) {
            stopTimer();
            this.metrics.recordSendMessage('failure');
            throw new RpcException({
                message: 'Message cannot belong to both a contact and a group.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        if (contactId) await this.validateContact(userId, contactId);
        if (groupId) await this.validateGroupMembership(userId, groupId);

        const msg = await this.prisma.message.create({
            data: {senderId: userId, contactId, groupId, content},
            select: {id: true, senderId: true, contactId: true, groupId: true, content: true, createdAt: true},
        });

        await this.publishToRedis('messages:new', msg);

        let recipientIdsData;

        if (groupId) {
            recipientIdsData = await firstValueFrom(
                this.redisService.send({ cmd: 'groups:get_membership_list' }, { groupId: groupId })
            );
        } else if (contactId) {
            const contact = await firstValueFrom(
                this.redisService.send({ cmd: 'contacts:find_contact_by_id' }, { id: contactId })
            );
            // Format it like this for consistency with groups:get_membership_list result
            recipientIdsData = [{ userId: contact.userAId }, { userId: contact.userBId }];
        }

        // groups:get_membership_list result: [{"userId":1},{"userId":2}]
        const recipientIdsList = recipientIdsData.filter((value: {userId: number}) => value.userId !== userId);

        for (const x of recipientIdsList) {
            this.redisPendingNotificationsRepository.incrementMessageNotification(x.userId, contactId, groupId);
        }

        this.metrics.recordSendMessage('success');
        stopTimer({ status: 'success' });
        return msg;
    }


    async list(data: ListMessagesDto) {
        const stopTimer = this.metrics.listMessagesDurationSeconds.startTimer({ status: 'failure' });
        const {userId, contactId, groupId} = data;

        if (contactId) await this.validateContact(userId, contactId);
        if (groupId) await this.validateGroupMembership(userId, groupId);

        stopTimer({ status: 'success' });
        this.metrics.recordListMessages('success');

        return this.prisma.message.findMany({
            where: {
                contactId,
                groupId,
            },
            orderBy: {createdAt: 'asc'},
        });
    }

    private async publishToRedis<T>(channel: string, content: T) {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log(`[REDIS] Publishing to channel: ${channel}`);
            await this.redisClient.publish(channel, JSON.stringify(content));
        }
    }
}
