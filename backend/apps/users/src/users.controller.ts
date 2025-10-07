import { Controller, Get } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { FindUserDto } from './dto/find-user.dto';
import {UserDto} from "@common/dtos/user.dto";


@Controller()
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @MessagePattern({ cmd: 'users:create_user' })
    async createUser(@Payload() data: CreateUserDto) {
        return this.usersService.create(data.email, data.password);
    }

    @MessagePattern({ cmd: 'users:find_user_by_id' })
    async findById(@Payload() data: { id: number }) {
        const user = await this.usersService.findById(data.id);
        if (!user) return null;
        const dto = new UserDto();
        dto.id = user.id;
        dto.email = user.email;
        dto.password =  user.password;
        return dto;
    }

    /* TODO: DELETE
    @MessagePattern({ cmd: 'find_email_by_user_id' })
    async findEmailById(@Payload() data: { id: number }) {
        return this.usersService.findEmailById(data.id);
    }


    @MessagePattern({ cmd: 'find_user_id_by_email' })
    async findIdByEmail(@Payload() data: { email: string }) {
        return this.usersService.findIdByEmail(data.email);
    }

     */

    @MessagePattern({ cmd: 'users:find_user_by_email' })
    async findByEmail(@Payload() data: FindUserDto) {
        const user = await this.usersService.findByEmail(data.email);
        if (!user) return null;
        const dto = new UserDto();
        dto.id = user.id;
        dto.email = user.email;
        dto.password =  user.password;
        return dto;
    }

    @MessagePattern({ cmd: 'users:me' })
    async me(@Payload() data: { userId: number; email: string; createdAt: string }) {
        return {
            id: data.userId,
            email: data.email,
            createdAt: data.createdAt,
        };
    }


    @Get('user_health')
    health() {
        return { ok: true };
    }
}
