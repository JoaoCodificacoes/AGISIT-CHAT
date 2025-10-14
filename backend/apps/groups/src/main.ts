import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { GroupsModule } from './groups.module';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {GroupsMetricsService} from "./groups.metrics.service";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(GroupsModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });


    const metricsServiceInstance = app.get(GroupsMetricsService);
    await bootstrapMetrics('groups-service-metrics', metricsServiceInstance);

    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(`Groups microservice listening to Redis`, 'Bootstrap');
}

bootstrap();
