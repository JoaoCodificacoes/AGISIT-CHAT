import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ContactsModule } from './contacts.module';
import { CONFIG } from '@common/config';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(ContactsModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    });

    await app.listen();
    Logger.log(
        `Contacts microservice listening on TCP ${CONFIG.CONTACTS_PORT}`,
        'Bootstrap'
    );
}

bootstrap();
