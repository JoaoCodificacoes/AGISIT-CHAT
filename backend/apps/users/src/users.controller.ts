import { Controller, Get, Logger } from '@nestjs/common'; // 🎯 Import Logger
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { FindUserDto } from './dto/find-user.dto';
import {UserDto} from "@common/dtos/user.dto";
import { UsersMetricsService } from './users.metrics.service';

@Controller()
export class UsersController {
    private readonly logger = new Logger(UsersController.name); // 🎯 Initialize Logger

    constructor(private readonly usersService: UsersService, private readonly metrics: UsersMetricsService) {}

    @MessagePattern({ cmd: 'users:create_user' })
    async createUser(@Payload() data: CreateUserDto) {
        this.logger.log(`Received create_user for email: ${data.email}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'users:create_user' });
        try {
            const res = await this.usersService.create(data.email, data.password);
            stopTimer && stopTimer({ status: 'success' });
            return res;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'users:find_user_by_id' })
    async findById(@Payload() data: { id: number }) {
        this.logger.log(`Received find_user_by_id for ID: ${data.id}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'users:find_user_by_id' });
        try {
            const user = await this.usersService.findById(data.id);

            stopTimer && stopTimer({ status: 'success' });
            if (!user) {
                this.logger.debug(`User ID ${data.id} not found.`);
                return null;
            }

            const dto = new UserDto();
            dto.id = user.id;
            dto.email = user.email;
            //TODO password aqui???
            dto.password =  user.password;

            return dto;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'users:find_user_by_email' })
    async findByEmail(@Payload() data: FindUserDto) {
        this.logger.log(`Received find_user_by_email for email: ${data.email}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'users:find_user_by_email' });
        try {
            const user = await this.usersService.findByEmail(data.email);

            stopTimer && stopTimer({ status: 'success' });
            if (!user) {
                this.logger.debug(`User email ${data.email} not found.`);
                return null;
            }

            const dto = new UserDto();
            dto.id = user.id;
            dto.email = user.email;
            dto.password =  user.password;

            return dto;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'users:me' })
    async me(@Payload() data: { userId: number; email: string; createdAt: string }) {
        this.logger.log(`Received users:me for userId: ${data.userId}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'users:me' });
        try {
            const res = {
                id: data.userId,
                email: data.email,
                createdAt: data.createdAt,
            };
            stopTimer && stopTimer({ status: 'success' });
            return res;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'users:find_many_by_ids' })
    async findManyByIds(@Payload() data: { ids: number[] }) {
        this.logger.log(`Received find_many_by_ids for IDs: ${data.ids.join(', ')}`);
        const users = await this.usersService.findManyByIds(data.ids);


        return users.map(user => ({
            id: user.id,
            email: user.email,
            // Never return the password hash
        }));
    }



    @Get('user_health')
    health() {
        this.logger.log('Health check called.');
        return { ok: true };
    }
}