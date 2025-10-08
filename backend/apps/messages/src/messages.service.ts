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

@Injectable()
export class MessagesService implements OnModuleInit {
    private readonly logger = new Logger(MessagesService.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
    ) { }

    async onModuleInit() {
        this.redisClient = createClient({
            url: CONFIG.REDIS_URL,
        });
        await this.redisClient.connect();
        this.logger.log('[MESSAGES_SERVICE] Connected to Redis');
    }

    private async validateContact(userId: number, contactId: number) {
        this.logger.debug(`Validating contact ID ${contactId} for user ID ${userId}`);

        const contact = await firstValueFrom(
            this.redisService.send({ cmd: 'contacts:find_contact_by_id' }, { id: contactId }),
        );

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            this.logger.warn(`Contact validation failed for contact ID ${contactId}.`);

            throw new RpcException({
                message: 'Contact not found or does not belong to the user.',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }

        return contact;
    }

    async create(userId: number, contactId: number, content: string) {

        await this.validateContact(userId, contactId);

        const msg = await this.prisma.message.create({
            data: { senderId: userId, contactId, content },
            select: { id: true, senderId: true, contactId: true, content: true, createdAt: true },
        });

        await this.publishToRedis('messages:new', msg);

        return msg;
    }

    async list(userId: number, contactId: number) {

        await this.validateContact(userId, contactId);

        return this.prisma.message.findMany({
            where: { contactId },
            orderBy: { createdAt: 'asc' },
            select: { id: true, senderId: true, contactId: true, content: true, createdAt: true },
        });
    }

    private async publishToRedis<T>(
        channel: string,
        content: T
    ): Promise<void> {
        if (this.redisClient && this.redisClient.publish) {
            this.logger.log("[REDIS] Publishing to content:", content, "content json:", JSON.stringify(content));
            await this.redisClient.publish(channel, JSON.stringify(content));
        }
    }
}