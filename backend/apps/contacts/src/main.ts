import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ContactsModule } from './contacts.module';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {ContactsMetricsService} from "./contacts.metrics.service";

async function bootstrap() {
    const app = await NestFactory.createMicroservice(ContactsModule, {
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    });

    const metricsServiceInstance = app.get(ContactsMetricsService);
    await bootstrapMetrics('contacts-service-metrics', metricsServiceInstance);

    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen();
    Logger.log(
        `Contacts microservice listening to Redis`,
        'Bootstrap'
    );
}

bootstrap();
