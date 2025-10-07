import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CONFIG } from '@common/config';

const clients = ClientsModule.register([
    {
        name: 'CONTACTS_SERVICE',
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
]);

@Module({
    imports: [clients],
    providers: [MessagesService, PrismaService],
    controllers: [MessagesController],
})
export class MessagesModule {}
