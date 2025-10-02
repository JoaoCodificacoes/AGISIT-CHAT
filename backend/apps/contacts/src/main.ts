import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import {ContactsModule} from "./contacts.module";
import { config } from 'dotenv';
config();

async function bootstrap() {
    const app = await NestFactory.createMicroservice(ContactsModule, {
        transport: Transport.TCP,
        options: { host: 'localhost', port: 4002 },
    });

    await app.listen();
    Logger.log(`Contacts microservice (TCP) listening on localhost:4002`, 'Bootstrap');
}
bootstrap();
