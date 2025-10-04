import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { CONFIG } from '@common/config'; // import centralized config

async function bootstrap() {
    const app = await NestFactory.createMicroservice(AuthModule, {
        transport: Transport.TCP,
        options: { host: '0.0.0.0', port: CONFIG.AUTH_PORT },
    });

    await app.listen();
    Logger.log(`Auth microservice listening on TCP ${CONFIG.AUTH_PORT}`, 'Bootstrap');
}

bootstrap();
