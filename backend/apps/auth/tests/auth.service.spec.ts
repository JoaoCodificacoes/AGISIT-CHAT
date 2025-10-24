import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../src/auth.service';
import { AuthMetricsService } from '../src/auth.metrics.service';
import { JwtService } from '@nestjs/jwt';
import { of, throwError } from 'rxjs';
import * as bcrypt from 'bcrypt';
import { HttpException, HttpStatus } from '@nestjs/common';
import {RpcException} from "@nestjs/microservices";


jest.mock('bcrypt');

describe('AuthService', () => {
    let service: AuthService;
    let redisServiceMock: any;
    let jwtServiceMock: any;
    let metricsMock: any;

    beforeEach(async () => {
        redisServiceMock = {
            send: jest.fn(),
        };

        jwtServiceMock = {
            signAsync: jest.fn(),
        };

        metricsMock = {
            recordRegisterAttempt: jest.fn(),
            recordLoginAttempt: jest.fn(),
            loginDurationSeconds: {
                startTimer: jest.fn().mockReturnValue(jest.fn()),
            },
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                { provide: 'REDIS_SERVICE', useValue: redisServiceMock },
                { provide: JwtService, useValue: jwtServiceMock },
                { provide: AuthMetricsService, useValue: metricsMock },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
    });

    // ---------------------
    // REGISTER TESTS
    // ---------------------
    describe('register', () => {
        it('should register a user successfully', async () => {
            const newUser = { id: 1, email: 'a@b.c' };
            redisServiceMock.send.mockReturnValue(of(newUser));

            const result = await service.register('a@b.c', '123');

            expect(redisServiceMock.send).toHaveBeenCalledWith(
                { cmd: 'users:create_user' },
                { email: 'a@b.c', password: '123' }
            );
            expect(metricsMock.recordRegisterAttempt).toHaveBeenCalledWith('success');
            expect(result).toEqual(newUser);
        });

        it('should throw RpcException for conflict error', async () => {
            const rpcError = { message: 'User exists', statusCode: HttpStatus.CONFLICT };
            redisServiceMock.send.mockReturnValue(throwError(() => rpcError));

            await expect(service.register('a@b.c', '123')).rejects.toThrow(RpcException);
            expect(metricsMock.recordRegisterAttempt).toHaveBeenCalledWith('failure');
        });

        it('should throw HttpException for other errors', async () => {
            const rpcError = { message: 'Internal error', statusCode: 500 };
            redisServiceMock.send.mockReturnValue(throwError(() => rpcError));

            await expect(service.register('a@b.c', '123')).rejects.toThrow(HttpException);
            expect(metricsMock.recordRegisterAttempt).toHaveBeenCalledWith('failure');
        });
    });

    // ---------------------
    // LOGIN TESTS
    // ---------------------
    describe('login', () => {
        it('should log in successfully and return access token', async () => {
            const user = { id: 1, email: 'a@b.c', password: 'hashed' };
            redisServiceMock.send.mockReturnValue(of(user));

            (bcrypt.compare as jest.Mock).mockResolvedValue(true);
            jwtServiceMock.signAsync.mockResolvedValue('token123');

            const result = await service.login('a@b.c', '123');

            expect(redisServiceMock.send).toHaveBeenCalledWith(
                { cmd: 'users:find_user_by_email' },
                { email: 'a@b.c' }
            );
            expect(bcrypt.compare).toHaveBeenCalledWith('123', 'hashed');
            expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({ sub: 1, email: 'a@b.c' });
            expect(metricsMock.recordLoginAttempt).toHaveBeenCalledWith('success');
            expect(result).toEqual({ access_token: 'token123' });
        });

        it('should throw RpcException if user not found', async () => {
            redisServiceMock.send.mockReturnValue(of(null));

            await expect(service.login('a@b.c', '123')).rejects.toThrow(RpcException);
            expect(metricsMock.recordLoginAttempt).toHaveBeenCalledWith('user_not_found');
        });

        it('should throw RpcException if password is invalid', async () => {
            const user = { id: 1, email: 'a@b.c', password: 'hashed' };
            redisServiceMock.send.mockReturnValue(of(user));

            (bcrypt.compare as jest.Mock).mockResolvedValue(false);

            await expect(service.login('a@b.c', 'wrong')).rejects.toThrow(RpcException);
            expect(metricsMock.recordLoginAttempt).toHaveBeenCalledWith('invalid_credentials');
        });
    });
});
