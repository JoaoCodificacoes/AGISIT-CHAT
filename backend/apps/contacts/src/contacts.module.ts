import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {CONFIG} from "./config";
import {ContactsMetricsService} from "./contacts.metrics.service";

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
    controllers: [ContactsController],
    providers: [ContactsService, PrismaService, ContactsMetricsService],
    exports: [ContactsMetricsService],
})
export class ContactsModule {}
