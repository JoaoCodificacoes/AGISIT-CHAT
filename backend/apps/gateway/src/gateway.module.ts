import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GatewayController } from './gateway.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '@common/jwt.strategy';
import { CONFIG } from '@common/config';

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
    providers: [JwtStrategy],
})
export class GatewayModule {}
