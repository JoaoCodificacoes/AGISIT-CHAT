import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { MessagesModule } from './messages.module';
import { CONFIG } from '@common/config';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(MessagesModule, {
        transport: Transport.TCP,
        options: { host: '0.0.0.0', port: Number(CONFIG.MESSAGES_PORT) },
    });

    await app.listen();
    Logger.log(`Messages microservice listening on TCP ${CONFIG.MESSAGES_PORT}`, 'Bootstrap');
}

bootstrap();
