import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Controller()
export class AuthController {
    private readonly logger = new Logger(AuthController.name);

    constructor(private readonly authService: AuthService) {}

    @MessagePattern({ cmd: 'register' })
    register(@Payload() data: any) {
        console.log('Auth received register', data);
        return this.authService.register(data.email, data.password);
    }


    @MessagePattern({ cmd: 'login' })
    login(@Payload() data: any) {
        this.logger.log(`Received login: ${JSON.stringify(data)}`);
        const result = this.authService.login(data.email, data.password);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }


    @MessagePattern({ cmd: 'logout' })
    logout(@Payload() data: any) {
        this.logger.log(`Received logout: ${JSON.stringify(data)}`);
        return { loggedOut: true };
    }

    @MessagePattern({ cmd: 'me' })
    me(@Payload() data: { userId: number; email: string }) {
        this.logger.log(`Received me: ${JSON.stringify(data)}`);
        const result = { email: data.email, userId: data.userId };
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }
}
