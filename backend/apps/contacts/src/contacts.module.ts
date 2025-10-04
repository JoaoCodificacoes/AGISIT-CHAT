import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { PrismaService } from './prisma/prisma.service';
import {ClientsModule, Transport} from "@nestjs/microservices";
import {ConfigModule, ConfigService} from "@nestjs/config";

@Module({
    providers: [ContactsService, PrismaService],
    controllers: [ContactsController],
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ClientsModule.registerAsync([
            {
                name: 'USERS_SERVICE',
                imports: [ConfigModule],
                inject: [ConfigService],
                useFactory: (config: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: 'localhost',
                        port: 4001,
                        retryAttempts: 5,
                        retryDelay: 3000,
                    },
                }),
            },
        ]),
    ],
    exports: [ContactsService],
})
export class ContactsModule {}
