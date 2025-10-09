import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { AuthMetricsService } from './auth.metrics.service';

@Controller()
export class AuthController {
    private readonly logger = new Logger(AuthController.name);

    constructor(
        private readonly authService: AuthService,
        private readonly metricsService: AuthMetricsService,
    ) {}

    @MessagePattern({ cmd: 'auth:register' })
    async register(@Payload() data: any) {
        this.logger.log(`Received register: ${JSON.stringify(data)}`);

        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'auth:register' });

        try {
            const result = await this.authService.register(data.email, data.password);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });

            throw error;
        }
    }


    @MessagePattern({ cmd: 'auth:login' })
    async login(@Payload() data: any) {
        this.logger.log(`Received login: ${JSON.stringify(data)}`);


        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'auth:login' });

        try {
            const result = await this.authService.login(data.email, data.password);

            this.logger.log(`Response: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });

            throw error;
        }
    }


    @MessagePattern({ cmd: 'auth:logout' })
    logout(@Payload() data: any) {
        this.logger.log(`Received logout: ${JSON.stringify(data)}`);
        return { loggedOut: true };
    }

    @MessagePattern({ cmd: 'auth:me' })
    me(@Payload() data: { userId: number; email: string }) {
        this.logger.log(`Received me: ${JSON.stringify(data)}`);
        const result = { email: data.email, userId: data.userId };
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }
}