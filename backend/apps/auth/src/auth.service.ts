import {
    Injectable,
    Inject,
    Logger, HttpStatus, HttpException, ConflictException
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {ClientProxy, RpcException} from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import {JwtService} from '@nestjs/jwt';
import {firstValueFrom} from 'rxjs';
import {CONFIG} from './config';
import {AuthMetricsService} from "./auth.metrics.service"; // ⬅️ Already correctly injected

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
        private readonly jwt: JwtService,
        private readonly metrics: AuthMetricsService
    ) {
        this.logger.log(`Redis URL from CONFIG: ${CONFIG.REDIS_URL}`);
    }

    async register(email: string, password: string) {

        try {
            const newUser = await firstValueFrom(
                this.redisService.send({ cmd: 'users:create_user' }, { email, password })
            );
            this.metrics.recordRegisterAttempt('success');
            return newUser;
        } catch (error) {
            const rpcError = error as RpcError;
            this.metrics.recordRegisterAttempt('failure');

            if (rpcError?.statusCode === HttpStatus.CONFLICT) {
                this.logger.debug(`rpc error: ${email}`);

                throw new RpcException({message: rpcError.message, statusCode: rpcError.statusCode});
            }

            throw new HttpException(
                rpcError?.message || 'An internal server error occurred.',
                rpcError?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    async login(email: string, password: string) {
        this.logger.debug(`Attempting login for email: ${email}`);


        const stopLoginTimer = this.metrics.loginDurationSeconds.startTimer({status: 'failure'});

        const user = await firstValueFrom(
            this.redisService.send({cmd: 'users:find_user_by_email'}, {email})
        )

        if (!user) {
            this.logger.warn(`Login failed: User not found for email: ${email}`);
            this.metrics.recordLoginAttempt('user_not_found');
            stopLoginTimer();
            throw new RpcException({message: 'Invalid credentials', statusCode: 401});
        }

        this.logger.debug(`User found: ${user.email}. Checking password...`);

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) {
            this.logger.warn(`Login failed: Incorrect password for email: ${email}`);
            this.metrics.recordLoginAttempt('invalid_credentials');
            stopLoginTimer();
            throw new RpcException({message: 'Invalid credentials', statusCode: 401});
        }

        this.logger.log(`Login successful for user ID: ${user.id}`);

        const payload = {sub: user.id, email: user.email};
        const access_token = await this.jwt.signAsync(payload);

        this.metrics.recordLoginAttempt('success');
        stopLoginTimer({status: 'success'});

        return {access_token};
    }
}