import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { MessagesModule } from './messages.module';
import { CONFIG } from '@common/config';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(MessagesModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    });

    await app.listen();
    Logger.log(`Messages microservice listening on TCP ${CONFIG.MESSAGES_PORT}`, 'Bootstrap');
}

bootstrap();
