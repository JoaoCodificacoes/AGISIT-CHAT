import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../src/users.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersMetricsService } from '../src/users.metrics.service';
import { EmailAlreadyRegisteredException } from '../src/users.service';
import { RpcException } from '@nestjs/microservices';
import { HttpStatus } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
    hash: jest.fn(),
}));

class PrismaServiceMock {
    user = {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
    };
}

class UsersMetricsServiceMock {
    createUserDurationSeconds = { startTimer: jest.fn().mockReturnValue(jest.fn()) };
    recordCreateUser = jest.fn();
    recordFindByEmail = jest.fn();
    recordFindById = jest.fn();
}

describe('UsersService', () => {
    let service: UsersService;
    let prisma: PrismaServiceMock;
    let metrics: UsersMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UsersService,
                { provide: PrismaService, useClass: PrismaServiceMock },
                { provide: UsersMetricsService, useClass: UsersMetricsServiceMock },
            ],
        }).compile();

        service = module.get<UsersService>(UsersService);
        prisma = module.get(PrismaService);
        metrics = module.get(UsersMetricsService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // -------------------
    // findManyByIds
    // -------------------
    it('findManyByIds returns [] for empty ids', async () => {
        await expect(service.findManyByIds([])).resolves.toEqual([]);
    });

    it('findManyByIds should return users for given ids', async () => {
        const mockUsers = [{ id: 1, email: 'user1@test.com' }, { id: 2, email: 'user2@test.com' }];
        prisma.user.findMany.mockResolvedValue(mockUsers);

        const result = await service.findManyByIds([1, 2]);

        expect(prisma.user.findMany).toHaveBeenCalledWith({ where: { id: { in: [1, 2] } } });
        expect(result).toEqual(mockUsers);
    });

    // -------------------
    // create
    // -------------------
    it('should create a user successfully', async () => {
        const email = 'test@test.com';
        const password = 'password123';
        const newUser = { id: 1, email };

        prisma.user.findUnique.mockResolvedValue(null);
        prisma.user.create.mockResolvedValue(newUser);

        const stopTimerMock = jest.fn();
        metrics.createUserDurationSeconds.startTimer.mockReturnValue(stopTimerMock);

        (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');

        const result = await service.create(email, password);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email } });
        expect(bcrypt.hash).toHaveBeenCalledWith(password, 10);
        expect(prisma.user.create).toHaveBeenCalledWith({
            data: { email, password: 'hashedPassword' },
            select: { id: true, email: true },
        });
        expect(metrics.recordCreateUser).toHaveBeenCalledWith('success');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
        expect(result).toEqual(newUser);
    });



    it('should throw RpcException if email exists', async () => {
        const email = 'test@test.com';
        const password = 'password123';
        prisma.user.findUnique.mockResolvedValue({ id: 1, email });
        const stopTimerMock = jest.fn();
        metrics.createUserDurationSeconds.startTimer.mockReturnValue(stopTimerMock);

        await expect(service.create(email, password)).rejects.toThrow(RpcException);
        expect(metrics.recordCreateUser).toHaveBeenCalledWith('email_conflict');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'email_conflict' });
    });

    it('should handle unexpected errors during create', async () => {
        const email = 'test@test.com';
        const password = 'password123';
        const error = new Error('Unexpected error');
        prisma.user.findUnique.mockRejectedValue(error);
        const stopTimerMock = jest.fn();
        metrics.createUserDurationSeconds.startTimer.mockReturnValue(stopTimerMock);

        await expect(service.create(email, password)).rejects.toThrow(error);
        expect(metrics.recordCreateUser).toHaveBeenCalledWith('failure');
        expect(stopTimerMock).toHaveBeenCalled();
    });

    // -------------------
    // findByEmail
    // -------------------
    it('should find user by email', async () => {
        const email = 'test@test.com';
        const user = { id: 1, email };
        prisma.user.findUnique.mockResolvedValue(user);

        const result = await service.findByEmail(email);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email } });
        expect(metrics.recordFindByEmail).toHaveBeenCalledWith('success');
        expect(result).toEqual(user);
    });

    it('should return null if user not found by email', async () => {
        const email = 'test@test.com';
        prisma.user.findUnique.mockResolvedValue(null);

        const result = await service.findByEmail(email);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email } });
        expect(metrics.recordFindByEmail).toHaveBeenCalledWith('not_found');
        expect(result).toBeNull();
    });

    it('should handle errors in findByEmail', async () => {
        const email = 'test@test.com';
        const error = new Error('DB error');
        prisma.user.findUnique.mockRejectedValue(error);

        await expect(service.findByEmail(email)).rejects.toThrow(error);
        expect(metrics.recordFindByEmail).toHaveBeenCalledWith('failure');
    });

    // -------------------
    // findById
    // -------------------
    it('should find user by id', async () => {
        const id = 1;
        const user = { id, email: 'test@test.com' };
        prisma.user.findUnique.mockResolvedValue(user);

        const result = await service.findById(id);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id } });
        expect(metrics.recordFindById).toHaveBeenCalledWith('success');
        expect(result).toEqual(user);
    });

    it('should return null if user not found by id', async () => {
        const id = 1;
        prisma.user.findUnique.mockResolvedValue(null);

        const result = await service.findById(id);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id } });
        expect(metrics.recordFindById).toHaveBeenCalledWith('not_found');
        expect(result).toBeNull();
    });

    it('should handle errors in findById', async () => {
        const id = 1;
        const error = new Error('DB error');
        prisma.user.findUnique.mockRejectedValue(error);

        await expect(service.findById(id)).rejects.toThrow(error);
        expect(metrics.recordFindById).toHaveBeenCalledWith('failure');
    });

    // -------------------
    // findEmailById
    // -------------------
    it('should find email by id', async () => {
        const id = 1;
        const user = { id, email: 'test@test.com' };
        prisma.user.findUnique.mockResolvedValue(user);

        const result = await service.findEmailById(id);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id } });
        expect(metrics.recordFindById).toHaveBeenCalledWith('success');
        expect(result).toEqual('test@test.com');
    });

    it('should return null if user not found by id in findEmailById', async () => {
        const id = 1;
        prisma.user.findUnique.mockResolvedValue(null);

        const result = await service.findEmailById(id);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id } });
        expect(metrics.recordFindById).toHaveBeenCalledWith('not_found');
        expect(result).toBeNull();
    });

    // -------------------
    // findIdByEmail
    // -------------------
    it('should find id by email', async () => {
        const email = 'test@test.com';
        const user = { id: 1, email };
        prisma.user.findUnique.mockResolvedValue(user);

        const result = await service.findIdByEmail(email);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email } });
        expect(metrics.recordFindByEmail).toHaveBeenCalledWith('success');
        expect(result).toEqual(1);
    });

    it('should return null if user not found by email in findIdByEmail', async () => {
        const email = 'test@test.com';
        prisma.user.findUnique.mockResolvedValue(null);

        const result = await service.findIdByEmail(email);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email } });
        expect(metrics.recordFindByEmail).toHaveBeenCalledWith('not_found');
        expect(result).toBeNull();
    });
});