import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { GatewayModule } from './gateway.module';
import {CONFIG} from "./config";
import {bootstrapMetrics} from "@common/metrics/ metrics.bootstrap";
import {GatewayMetricsService} from "./gateway.metrics.service";
import {RedisConnectionsKeeper} from "@common/redis/RedisConnectionsKeeper";
import {RedisIOAdapter} from "@common/redis/RedisIOAdapter";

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
    const connectionsKeeper = app.get(RedisConnectionsKeeper);
    app.useWebSocketAdapter(new RedisIOAdapter(app, connectionsKeeper));
    app.useLogger(['error', 'warn', 'log', 'debug', 'verbose']);

    await app.listen(CONFIG.GATEWAY_PORT);
    Logger.log(`Gateway microservice listening on ${CONFIG.GATEWAY_PORT}`, 'Bootstrap');
}

bootstrap();
