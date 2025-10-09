import {Module} from '@nestjs/common';
import {AuthService} from './auth.service';
import {AuthController} from './auth.controller';
import {JwtModule} from '@nestjs/jwt';
import {ClientsModule, Transport} from '@nestjs/microservices';
import {JwtStrategy} from '@common/jwt.strategy';
import {CONFIG} from "./config";
import {AuthMetricsService} from "./auth.metrics.service";

const clients = ClientsModule.register([
    {
        name: 'REDIS_SERVICE',
        transport: Transport.REDIS,
        options: {
            host: CONFIG.REDIS_HOST,
            port: CONFIG.REDIS_PORT,
            retryAttempts: Infinity,
            retryDelay: 3000,
        },
    },
]);

@Module({
    imports: [
        JwtModule.register({
            secret: CONFIG.JWT_SECRET,
            signOptions: {expiresIn: CONFIG.JWT_EXPIRES_IN || '1h'},
        }),
        clients,
    ],
    controllers: [AuthController],
    providers: [AuthService, JwtStrategy,AuthMetricsService],
    exports: [AuthMetricsService],
})
export class AuthModule {
}
