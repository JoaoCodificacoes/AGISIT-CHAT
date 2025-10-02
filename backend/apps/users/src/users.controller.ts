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

    @Get('health')
    health() {
        return { ok: true };
    }
}
