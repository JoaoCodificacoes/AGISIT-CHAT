import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from '../src/users.controller';
import { UserDto } from '@common/dtos/user.dto';
import { RpcException } from '@nestjs/microservices';

class UsersServiceMock {
    create = jest.fn();
    findById = jest.fn();
    findByEmail = jest.fn();
    findManyByIds = jest.fn();
}
class UsersMetricsServiceMock {
    rpcRequestDuration = {
        startTimer: jest.fn().mockReturnValue(jest.fn()),
    };
}

describe('UsersController', () => {
    let controller: UsersController;
    let service: UsersServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [UsersController],
            providers: [
                { provide: require('../src/users.service').UsersService, useClass: UsersServiceMock },
                { provide: require('../src/users.metrics.service').UsersMetricsService, useClass: UsersMetricsServiceMock },
            ],
        }).compile();

        controller = module.get<UsersController>(UsersController);
        service = module.get(require('../src/users.service').UsersService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    it('health returns ok', () => {
        expect(controller.health()).toEqual({ ok: true });
    });

    describe('createUser', () => {
        it('should call usersService.create and return result', async () => {
            const dto = { email: 'test@test.com', password: 'password123' };
            const mockResult = { id: 1, email: dto.email, password: dto.password };
            service.create.mockResolvedValue(mockResult);

            const result = await controller.createUser(dto);

            expect(service.create).toHaveBeenCalledWith(dto.email, dto.password);
            expect(result).toEqual(mockResult);
        });

        it('should propagate errors from usersService.create', async () => {
            const dto = { email: 'fail@test.com', password: 'password123' };
            service.create.mockRejectedValue(new RpcException('fail'));

            await expect(controller.createUser(dto)).rejects.toThrow(RpcException);
        });
    });

    describe('findById', () => {
        it('should return a UserDto if found', async () => {
            const mockUser = { id: 1, email: 'test@test.com', password: 'pass' };
            service.findById.mockResolvedValue(mockUser);

            const result = await controller.findById({ id: 1 });

            expect(service.findById).toHaveBeenCalledWith(1);
            expect(result).toEqual(expect.objectContaining({ id: 1, email: 'test@test.com', password: 'pass' }));
            expect(result).toBeInstanceOf(UserDto);
        });

        it('should return null if user not found', async () => {
            service.findById.mockResolvedValue(null);

            const result = await controller.findById({ id: 999 });
            expect(result).toBeNull();
        });
    });

    describe('findByEmail', () => {
        it('should return a UserDto if found', async () => {
            const mockUser = { id: 1, email: 'test@test.com', password: 'pass' };
            service.findByEmail.mockResolvedValue(mockUser);

            const result = await controller.findByEmail({ email: 'test@test.com' });

            expect(service.findByEmail).toHaveBeenCalledWith('test@test.com');
            expect(result).toEqual(expect.objectContaining({ id: 1, email: 'test@test.com', password: 'pass' }));
            expect(result).toBeInstanceOf(UserDto);
        });

        it('should return null if user not found', async () => {
            service.findByEmail.mockResolvedValue(null);

            const result = await controller.findByEmail({ email: 'missing@test.com' });
            expect(result).toBeNull();
        });
    });



    describe('findManyByIds', () => {
        it('should map users to DTO without password', async () => {
            const users = [
                { id: 1, email: 'a@test.com', password: 'pass1' },
                { id: 2, email: 'b@test.com', password: 'pass2' },
            ];
            service.findManyByIds.mockResolvedValue(users);

            const result = await controller.findManyByIds({ ids: [1, 2] });

            expect(service.findManyByIds).toHaveBeenCalledWith([1, 2]);
            expect(result).toEqual([
                { id: 1, email: 'a@test.com' },
                { id: 2, email: 'b@test.com' },
            ]);
            expect(result[0]).not.toHaveProperty('password');
        });
    });
});
