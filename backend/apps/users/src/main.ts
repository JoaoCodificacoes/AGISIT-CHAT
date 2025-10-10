import { NestFactory } from '@nestjs/core';
import { UsersModule } from './users.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {UsersMetricsService} from "./users.metrics.service";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(UsersModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });

    const metricsServiceInstance = app.get(UsersMetricsService);
    await bootstrapMetrics('users-service-metrics', metricsServiceInstance);

    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(`Users microservice listening to Redis`, 'Bootstrap');
}

bootstrap();
