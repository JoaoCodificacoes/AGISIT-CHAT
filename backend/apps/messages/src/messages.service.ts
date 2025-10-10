import {
    Injectable,
    Inject,
    OnModuleInit,
    Logger,
    HttpStatus
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from './prisma/prisma.service';
import { createClient, RedisClientType } from "redis";
import { CONFIG } from "./config";
import {CreateMessageDto} from "./dto/create-message.dto";
import {ListMessagesDto} from "./dto/list-messages.dto";

@Injectable()
export class MessagesService implements OnModuleInit {
    private readonly logger = new Logger(MessagesService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy, // microservice calls
    ) {}

    async onModuleInit() {
        this.redisClient = createClient({ url: CONFIG.REDIS_URL });
        await this.redisClient.connect();
        this.logger.log('[MESSAGES_SERVICE] Connected to Redis');
    }

    private async validateContact(userId: number, contactId: number) {
        const contact = await firstValueFrom(
            this.redisService.send({ cmd: 'contacts:find_contact_by_id' }, { id: contactId })
        );

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            throw new RpcException({
                message: 'Contact not found or does not belong to the user.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        return contact;
    }

    private async validateGroupMembership(userId: number, groupId: number) {
        const membership = await firstValueFrom(
            this.redisService.send({ cmd: 'groups:get_membership' }, { groupId, userId })
        ).catch(() => null);

        if (!membership) {
            throw new RpcException({
                message: 'User is not a member of this group.',
                statusCode: HttpStatus.FORBIDDEN,
            });
        }

        return membership;
    }


    async create(data: CreateMessageDto) {
        const { userId, contactId, groupId, content } = data;

        if (contactId) await this.validateContact(userId, contactId);
        if (groupId) await this.validateGroupMembership(userId, groupId);

        const msg = await this.prisma.message.create({
            data: { senderId: userId, contactId, groupId, content },
            select: { id: true, senderId: true, contactId: true, groupId: true, content: true, createdAt: true },
        });

        await this.publishToRedis('messages:new', msg);

        return msg;
    }


    async list(data: ListMessagesDto) {
        const { userId, contactId, groupId } = data;

        if (contactId) await this.validateContact(userId, contactId);
        if (groupId) await this.validateGroupMembership(userId, groupId);

        const select: Record<string, boolean> = {
            id: true,
            senderId: true,
            content: true,
            createdAt: true,
        };

        if (contactId !== undefined) select.contactId = true;
        if (groupId !== undefined) select.groupId = true;

        return this.prisma.message.findMany({
            where: { contactId, groupId },
            orderBy: { createdAt: 'asc' },
            select,
        });
    }


    private async publishToRedis<T>(channel: string, content: T) {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log(`[REDIS] Publishing to channel: ${channel}`);
            await this.redisClient.publish(channel, JSON.stringify(content));
        }
    }
}
