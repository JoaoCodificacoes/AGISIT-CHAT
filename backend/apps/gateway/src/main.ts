import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { GatewayModule } from './gateway.module';
import { config } from 'dotenv';
config();

async function bootstrap() {
    const app = await NestFactory.create(GatewayModule);

    // API prefix
    app.setGlobalPrefix('api');

    app.enableCors({
        origin: 'http://localhost:3000',
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        allowedHeaders: 'Content-Type, Authorization',
    });

    await app.listen(3001);
    Logger.log(`API Gateway listening on http://localhost:3001`, 'Bootstrap');
}
bootstrap();
