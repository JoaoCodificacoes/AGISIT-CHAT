import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { GatewayModule } from './gateway.module';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {GatewayMetricsService} from "./gateway.metrics.service";

async function bootstrap() {
    const app = await NestFactory.create(GatewayModule);

    app.setGlobalPrefix('api');
    app.enableCors({
        origin: 'http://localhost:3000',
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        allowedHeaders: 'Content-Type, Authorization',
    });

    const metricsServiceInstance = app.get(GatewayMetricsService);
    await bootstrapMetrics('gateway-service-metrics', metricsServiceInstance);

    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);
    await app.listen(CONFIG.GATEWAY_PORT);
    Logger.log(`Gateway microservice listening on ${CONFIG.GATEWAY_PORT}`, 'Bootstrap');
}

bootstrap();
