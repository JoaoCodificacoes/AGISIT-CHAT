import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CONFIG } from '@common/config';

const clients = ClientsModule.register([
    {
        name: 'USERS_SERVICE',
        transport: Transport.TCP,
        options: {
            host: CONFIG.USERS_HOST,
            port: CONFIG.USERS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
]);

@Module({
    imports: [clients],
    controllers: [ContactsController],
    providers: [ContactsService, PrismaService],
})
export class ContactsModule {}
