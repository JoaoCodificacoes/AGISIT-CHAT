import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import {MessagesModule} from "./messages.module";
import { config } from 'dotenv';
config();

async function bootstrap() {
    const app = await NestFactory.createMicroservice(MessagesModule, {
        transport: Transport.TCP,
        options: { host: 'localhost', port: 4003 },
    });

    await app.listen();
    Logger.log(`messages microservice (TCP) listening on localhost:4003`, 'Bootstrap');
}
bootstrap();
