import { NestFactory } from '@nestjs/core';
import { UsersModule } from './users.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { CONFIG } from '@common/config';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(UsersModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    });

    await app.listen();
    Logger.log(`Users microservice listening on TCP ${CONFIG.USERS_PORT}`, 'Bootstrap');
}

bootstrap();
