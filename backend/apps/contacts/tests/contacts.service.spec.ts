import { Test, TestingModule } from '@nestjs/testing';
import { ContactsService } from '../src/contacts.service';
import { of } from 'rxjs';

// === Mocks ===
class PrismaServiceMock {
    contact = {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
        findFirst: jest.fn(),
    };
}

class ContactsMetricsServiceMock {
    listContactsDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    addContactDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    removeContactDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    resolveUserIdsDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getContactOtherEmailDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getUserByIdDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getUserByEmailDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };

    recordListContacts = jest.fn();
    recordAddContact = jest.fn();
    recordRemoveContact = jest.fn();
    recordResolveUserIds = jest.fn();
    recordGetContactOtherEmail = jest.fn();
    recordGetUserById = jest.fn();
    recordGetUserByEmail = jest.fn();
}

class RedisPendingNotificationsRepositoryMock {
    addContactNotification = jest.fn();
    addDeletedContactNotification = jest.fn();
}

const RedisClientProxyMock = {
    send: jest.fn().mockReturnValue(of(null)),
};

describe('ContactsService', () => {
    let service: ContactsService;
    let prisma: PrismaServiceMock;
    let metrics: ContactsMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ContactsService,
                { provide: require('../src/prisma/prisma.service').PrismaService, useClass: PrismaServiceMock },
                { provide: 'REDIS_SERVICE', useValue: RedisClientProxyMock },
                { provide: require('../src/contacts.metrics.service').ContactsMetricsService, useClass: ContactsMetricsServiceMock },
                { provide: require('@common/redis/redis.redisPendingNotificationsRepository').RedisPendingNotificationsRepository, useClass: RedisPendingNotificationsRepositoryMock },
            ],
        }).compile();

        service = module.get<ContactsService>(ContactsService);
        prisma = module.get(require('../src/prisma/prisma.service').PrismaService);
        metrics = module.get(require('../src/contacts.metrics.service').ContactsMetricsService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    // === Basic definition test ===
    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // === Example: list() test ===
    describe('list()', () => {
        it('should list contacts with enriched email info', async () => {
            prisma.contact.findMany.mockResolvedValue([
                { id: 1, userAId: 1, userBId: 2, createdAt: new Date() },
            ]);

            // Mock internal getUserByUserId calls
            (service as any).getUserByUserId = jest.fn().mockResolvedValue({ id: 2, email: 'test@example.com' });

            const result = await service.list(1);

            expect(prisma.contact.findMany).toHaveBeenCalled();
            expect(result).toEqual([
                expect.objectContaining({ id: 1, email: 'test@example.com' }),
            ]);
            expect(metrics.recordListContacts).toHaveBeenCalledWith('success');
        });

        it('should throw if user is not found', async () => {
            prisma.contact.findMany.mockResolvedValue([
                { id: 1, userAId: 1, userBId: 999, createdAt: new Date() },
            ]);
            (service as any).getUserByUserId = jest.fn().mockResolvedValue(null);

            await expect(service.list(1)).rejects.toThrow();
            expect(metrics.recordListContacts).toHaveBeenCalledWith('failure_to_retrieve_email');
        });
    });

    // === Example: add() test ===
    describe('add()', () => {
        it('should add a contact successfully', async () => {
            (service as any).getUserByEmail = jest.fn().mockResolvedValue({ id: 2, email: 'other@example.com' });
            (service as any).getUserByUserId = jest.fn().mockResolvedValue({ id: 1, email: 'me@example.com' });
            prisma.contact.create.mockResolvedValue({ id: 123, createdAt: new Date(), userAId: 1, userBId: 2 });
            (service as any).publishToRedis = jest.fn();

            const result = await service.add(1, 'other@example.com');

            expect(prisma.contact.create).toHaveBeenCalled();
            expect(result).toHaveProperty('id', 123);
            expect(metrics.recordAddContact).toHaveBeenCalledWith('success');
        });

        it('should throw if target email not found', async () => {
            (service as any).getUserByEmail = jest.fn().mockResolvedValue(null);
            await expect(service.add(1, 'unknown@example.com')).rejects.toThrow();
            expect(metrics.recordAddContact).toHaveBeenCalledWith('email_not_registered');
        });
    });
});
