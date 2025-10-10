import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { MessagesModule } from './messages.module';
import {CONFIG} from "./config";
import {MessagesMetricsService} from "./messages.metrics.service";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(MessagesModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });

    const metricsServiceInstance = app.get(MessagesMetricsService);
    await bootstrapMetrics('messages-service-metrics', metricsServiceInstance);

    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(`Messages microservice listening to Redis`, 'Bootstrap');
}

bootstrap();
