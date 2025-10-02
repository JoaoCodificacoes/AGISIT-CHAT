import { Controller, Get } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { FindUserDto } from './dto/find-user.dto';

@Controller()
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @MessagePattern({ cmd: 'create_user' })
    async createUser(@Payload() data: CreateUserDto) {
        return this.usersService.create(data.email, data.password);
    }

    @MessagePattern({ cmd: 'find_user_by_email' })
    async findByEmail(@Payload() data: FindUserDto) {
        return this.usersService.findByEmail(data.email);
    }

    @MessagePattern({ cmd: 'me' })
    async me(@Payload() data: { userId: number; email: string; createdAt: string }) {
        return {
            id: data.userId,         // frontend expects `id`
            email: data.email,
            createdAt: data.createdAt,
        };
    }


    @Get('health')
    health() {
        return { ok: true };
    }
}
