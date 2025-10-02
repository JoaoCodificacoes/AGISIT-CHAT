import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GatewayController } from './gateway.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '@common/jwt.strategy';


@Module({
    imports: [
        PassportModule,
        JwtModule.register({ secret: process.env.JWT_SECRET || 'secret', signOptions: { expiresIn: '1h' } }),
        ClientsModule.register([
            { name: 'AUTH_SERVICE', transport: Transport.TCP, options: { host: 'localhost', port: 4000 } },
            { name: 'USERS_SERVICE', transport: Transport.TCP, options: { host: 'localhost', port: 4001 } },
            { name: 'CONTACTS_SERVICE', transport: Transport.TCP, options: { host: 'localhost', port: 4002 } },
            { name: 'MESSAGES_SERVICE', transport: Transport.TCP, options: { host: 'localhost', port: 4003 } },
        ]),
    ],
    controllers: [GatewayController],
    providers: [JwtStrategy],
})
export class GatewayModule {}
