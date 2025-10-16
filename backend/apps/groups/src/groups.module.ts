import { Module } from '@nestjs/common';
import { GroupsService } from './groups.service';
import { GroupsController } from './groups.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {CONFIG} from "./config";
import {GroupsMetricsService} from "./groups.metrics.service";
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
    providers: [GroupsService, PrismaService, GroupsMetricsService, RedisUsersOnlineRepository, RedisPendingNotificationsRepository],
    controllers: [GroupsController],
    exports: [GroupsMetricsService],
})
export class GroupsModule {}
