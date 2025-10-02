import { NestFactory } from '@nestjs/core';
import { UsersModule } from './users.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { config } from 'dotenv';
config();

async function bootstrap() {
    const app = await NestFactory.createMicroservice(UsersModule, {
        transport: Transport.TCP,
        options: { host: 'localhost', port: 4001 },
    });

    await app.listen();
    Logger.log(`Users microservice (TCP) listening on localhost:4001`, 'Bootstrap');
}
bootstrap();
