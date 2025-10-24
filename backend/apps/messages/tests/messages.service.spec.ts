import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from '../src/messages.service';
import { of } from 'rxjs';
import { RpcException } from '@nestjs/microservices';

class PrismaServiceMock {
    message = {
        findMany: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
    };
}

class MessagesMetricsServiceMock {
    sendMessageDurationSeconds = { startTimer: jest.fn().mockReturnValue(jest.fn()) };
    listMessagesDurationSeconds = { startTimer: jest.fn().mockReturnValue(jest.fn()) };
    validateContactDurationSeconds = { startTimer: jest.fn().mockReturnValue(jest.fn()) };
    validateGroupMembershipDurationSeconds = { startTimer: jest.fn().mockReturnValue(jest.fn()) };
    recordSendMessage = jest.fn();
    recordListMessages = jest.fn();
    recordValidateContact = jest.fn();
    recordValidateGroupMembership = jest.fn();
}

class RedisPendingNotificationsRepositoryMock {
    incrementMessageNotification = jest.fn();
}

const RedisClientProxyMock = {
    send: jest.fn().mockReturnValue(of(null)),
};

describe('MessagesService', () => {
    let service: MessagesService;
    let prisma: PrismaServiceMock;
    let metrics: MessagesMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MessagesService,
                { provide: require('../src/prisma/prisma.service').PrismaService, useClass: PrismaServiceMock },
                { provide: 'REDIS_SERVICE', useValue: RedisClientProxyMock },
                { provide: require('../src/messages.metrics.service').MessagesMetricsService, useClass: MessagesMetricsServiceMock },
                { provide: require('@common/redis/redis.redisPendingNotificationsRepository').RedisPendingNotificationsRepository, useClass: RedisPendingNotificationsRepositoryMock },
            ],
        }).compile();

        service = module.get<MessagesService>(MessagesService);
        prisma = module.get(require('../src/prisma/prisma.service').PrismaService);
        metrics = module.get(require('../src/messages.metrics.service').MessagesMetricsService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('create', () => {
        it('should create a message for a contact', async () => {
            const dto = { userId: 1, contactId: 2, content: 'Hello' };
            const mockMessage = { id: 1, ...dto };
            prisma.message.create.mockResolvedValue(mockMessage);
            RedisClientProxyMock.send.mockReturnValue(of({ userAId: 1, userBId: 2 }));

            const result = await service.create(dto);

            expect(prisma.message.create).toHaveBeenCalledWith(expect.objectContaining({
                data: { senderId: 1, contactId: 2, groupId: undefined, content: 'Hello' },
            }));
            expect(result).toEqual(mockMessage);
            expect(metrics.recordSendMessage).toHaveBeenCalledWith('success');
        });

        it('should throw if both contactId and groupId are provided', async () => {
            const dto = { userId: 1, contactId: 2, groupId: 3, content: 'Hello' };

            await expect(service.create(dto)).rejects.toThrow(RpcException);
            expect(metrics.recordSendMessage).toHaveBeenCalledWith('failure');
        });

        it('should create a message for a group', async () => {
            const dto = { userId: 1, groupId: 5, content: 'Hi team' };
            const mockMessage = { id: 1, ...dto };
            prisma.message.create.mockResolvedValue(mockMessage);
            RedisClientProxyMock.send.mockImplementation(({ cmd }) => {
                if (cmd === 'groups:get_membership') return of({ userId: 1 });
                if (cmd === 'groups:get_membership_list') return of([{ userId: 1 }, { userId: 2 }]);
            });

            const result = await service.create(dto);

            expect(prisma.message.create).toHaveBeenCalledWith(expect.objectContaining({
                data: { senderId: 1, contactId: undefined, groupId: 5, content: 'Hi team' },
            }));
            expect(result).toEqual(mockMessage);
            expect(metrics.recordSendMessage).toHaveBeenCalledWith('success');
        });
    });

    describe('list', () => {
        it('should list messages for a contact', async () => {
            const dto = { userId: 1, contactId: 2 };
            prisma.message.findMany.mockResolvedValue([{ id: 1, content: 'Hello' }]);
            RedisClientProxyMock.send.mockReturnValue(of({ userAId: 1, userBId: 2 }));

            const result = await service.list(dto);

            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { contactId: 2, groupId: undefined },
                orderBy: { createdAt: 'asc' },
            });
            expect(result).toEqual([{ id: 1, content: 'Hello' }]);
            expect(metrics.recordListMessages).toHaveBeenCalledWith('success');
        });

        it('should list messages for a group', async () => {
            const dto = { userId: 1, groupId: 5 };
            prisma.message.findMany.mockResolvedValue([{ id: 1, content: 'Team message' }]);
            RedisClientProxyMock.send.mockReturnValue(of({ userId: 1 }));

            const result = await service.list(dto);

            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { contactId: undefined, groupId: 5 },
                orderBy: { createdAt: 'asc' },
            });
            expect(result).toEqual([{ id: 1, content: 'Team message' }]);
            expect(metrics.recordListMessages).toHaveBeenCalledWith('success');
        });
    });
});
