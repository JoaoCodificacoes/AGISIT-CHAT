import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GatewayController } from './gateway.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '@common/jwt.strategy';
import { SocketServer} from "./gateway.socketServer";
import { WsJwtGuard } from "./WsJwtGuard";
import { CONFIG } from '@common/config';
import {RedisBridge} from "./gateway.redisBridge";

console.log('Gateway microservices config:');
console.log('AUTH_SERVICE', CONFIG.AUTH_HOST, CONFIG.AUTH_PORT);
console.log('USERS_SERVICE', CONFIG.USERS_HOST, CONFIG.USERS_PORT);
console.log('CONTACTS_SERVICE', CONFIG.CONTACTS_HOST, CONFIG.CONTACTS_PORT);
console.log('MESSAGES_SERVICE', CONFIG.MESSAGES_HOST, CONFIG.MESSAGES_PORT);


const microservices = ClientsModule.register([
    {
        name: 'AUTH_SERVICE',
        transport: Transport.TCP,
        options: {
            host: CONFIG.AUTH_HOST,
            port: CONFIG.AUTH_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
    {
        name: 'USERS_SERVICE',
        transport: Transport.TCP,
        options: {
            host: CONFIG.USERS_HOST,
            port: CONFIG.USERS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
    {
        name: 'CONTACTS_SERVICE',
        transport: Transport.TCP,
        options: {
            host: CONFIG.CONTACTS_HOST,
            port: CONFIG.CONTACTS_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
    {
        name: 'MESSAGES_SERVICE',
        transport: Transport.TCP,
        options: {
            host: CONFIG.MESSAGES_HOST,
            port: CONFIG.MESSAGES_PORT,
            retryAttempts: 5,
            retryDelay: 3000,
        },
    },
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
    providers: [JwtStrategy, SocketServer, WsJwtGuard, RedisBridge], // TODO verify if JwtStrategy is needed here
})
export class GatewayModule {}
