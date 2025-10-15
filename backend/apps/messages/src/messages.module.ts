import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {CONFIG} from "./config";
import { MessagesMetricsService } from './messages.metrics.service';
import {RedisUsersOnlineRepository} from "@common/redis/redis.redisUsersOnlineRepository";
import {RedisPendingNotificationsRepository} from "@common/redis/redis.redisPendingNotificationsRepository";

const clients = ClientsModule.register([
    {
        name: 'REDIS_SERVICE',
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    },
]);

@Module({
    imports: [clients],
    providers: [MessagesService, PrismaService, MessagesMetricsService, RedisUsersOnlineRepository, RedisPendingNotificationsRepository],
    controllers: [MessagesController],
    exports: [MessagesMetricsService],
})
export class MessagesModule {}
