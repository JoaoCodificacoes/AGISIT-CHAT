import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {AuthMetricsService} from "./auth.metrics.service";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(AuthModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });

    const metricsServiceInstance = app.get(AuthMetricsService);

    await bootstrapMetrics('auth-service-metrics', metricsServiceInstance);
    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(`Auth microservice listening to Redis`, 'Bootstrap');
}

bootstrap();
