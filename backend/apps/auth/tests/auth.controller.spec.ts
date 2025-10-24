import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../src/auth.controller';

class AuthServiceMock {
    register = jest.fn();
    login = jest.fn();
}

class AuthMetricsServiceMock {
    rpcRequestDuration = {
        startTimer: jest.fn().mockReturnValue(jest.fn()),
    };
}


describe('AuthController', () => {
    let controller: AuthController;
    let authService: AuthServiceMock;
    let metricsService: AuthMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [AuthController],
            providers: [
                { provide: require('../src/auth.service').AuthService, useClass: AuthServiceMock },
                { provide: require('../src/auth.metrics.service').AuthMetricsService, useClass: AuthMetricsServiceMock },
            ],
        }).compile();

        controller = module.get<AuthController>(AuthController);
        authService = module.get(require('../src/auth.service').AuthService);
        metricsService = module.get(require('../src/auth.metrics.service').AuthMetricsService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    it('logout returns loggedOut true', () => {
        expect(controller.logout({} as any)).toEqual({ loggedOut: true });
    });

    it('me echoes email and userId', () => {
        const res = controller.me({ userId: 1, email: 'a@b.c' });
        expect(res).toEqual({ email: 'a@b.c', userId: 1 });
    });

    it('register calls authService.register and returns result', async () => {
        const mockResult = { id: 1, email: 'a@b.c' };
        authService.register.mockResolvedValue(mockResult);

        const result = await controller.register({ email: 'a@b.c', password: '123' });

        expect(authService.register).toHaveBeenCalledWith('a@b.c', '123');
        expect(result).toEqual(mockResult);
        expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'auth:register' });
    });

    it('register handles errors and stops timer', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        authService.register.mockRejectedValue(new Error('fail'));

        await expect(controller.register({ email: 'a@b.c', password: '123' })).rejects.toThrow('fail');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    it('login calls authService.login and returns result', async () => {
        const mockResult = { access_token: 'xyz' };
        authService.login.mockResolvedValue(mockResult);

        const result = await controller.login({ email: 'a@b.c', password: '123' });

        expect(authService.login).toHaveBeenCalledWith('a@b.c', '123');
        expect(result).toEqual(mockResult);
        expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'auth:login' });
    });

    it('login handles errors and stops timer', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        authService.login.mockRejectedValue(new Error('bad login'));

        await expect(controller.login({ email: 'a@b.c', password: '123' })).rejects.toThrow('bad login');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });
});

