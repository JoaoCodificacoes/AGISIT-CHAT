import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(AuthModule, {
        transport: Transport.TCP,
        options: { host: 'localhost', port: 4000 },
    });

    await app.listen();
    Logger.log('Auth microservice listening on TCP 4000', 'Bootstrap');
}
bootstrap();
