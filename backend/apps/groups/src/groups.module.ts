import { Module } from '@nestjs/common';
import { GroupsService } from './groups.service';
import { GroupsController } from './groups.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {CONFIG} from "./config";
import {GroupMetricsService} from "./group.metrics.service";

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
    providers: [GroupsService, PrismaService,GroupMetricsService],
    controllers: [GroupsController],
    exports: [GroupMetricsService],
})
export class GroupsModule {}
