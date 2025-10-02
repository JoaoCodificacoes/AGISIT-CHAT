import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Controller()
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @MessagePattern({ cmd: 'register' })
    register(@Payload() data: RegisterDto) {
        return this.authService.register(data.email, data.password);
    }

    @MessagePattern({ cmd: 'login' })
    login(@Payload() data: LoginDto) {
        return this.authService.login(data.email, data.password);
    }

    @MessagePattern({ cmd: 'logout' })
    logout(@Payload() data: any) {
        return { loggedOut: true };
    }

    @MessagePattern({ cmd: 'me' })
    me(@Payload() data: { userId: number; email: string }) {

        return { email: data.email, userId: data.userId };
    }
}
