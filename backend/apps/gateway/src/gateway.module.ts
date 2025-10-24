import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GatewayController } from './gateway.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '@common/jwt.strategy';
import { SocketServer} from "./websocket/gateway.socketServer";
import { WsJwtGuard } from "./websocket/WsJwtGuard";
import {RedisBridge} from "./redis/gateway.redisBridge";
import {CONFIG} from "./config";
import {RedisUsersOnlineRepository} from '@common/redis/redis.redisUsersOnlineRepository';
import {RedisPendingNotificationsRepository} from '@common/redis/redis.redisPendingNotificationsRepository';
import {GatewayMetricsService} from "./gateway.metrics.service";
import {RedisConnectionsKeeper} from "@common/redis/RedisConnectionsKeeper";


const microservices = ClientsModule.register([
    {
        name: 'REDIS_SERVICE',
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    }
]);

@Module({
    imports: [
        PassportModule,
        JwtModule.register({
            secret: CONFIG.JWT_SECRET,
            signOptions: { expiresIn: CONFIG.JWT_EXPIRES_IN || '1h' },
        }),
        microservices,
    ],
    controllers: [GatewayController],
    providers: [
        JwtStrategy,
        SocketServer,
        WsJwtGuard,
        RedisBridge,
        RedisUsersOnlineRepository,
        RedisPendingNotificationsRepository,
        RedisConnectionsKeeper,
        GatewayMetricsService
    ],
    exports:[GatewayMetricsService]
})
export class GatewayModule {}
