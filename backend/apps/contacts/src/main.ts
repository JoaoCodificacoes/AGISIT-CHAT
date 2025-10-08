import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ContactsModule } from './contacts.module';
import {CONFIG} from "./config";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(ContactsModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });
    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(
        `Contacts microservice listening to Redis`,
        'Bootstrap'
    );
}

bootstrap();
