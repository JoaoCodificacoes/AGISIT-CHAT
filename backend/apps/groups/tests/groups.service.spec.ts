import { Test, TestingModule } from '@nestjs/testing';
import { GroupsService } from '../src/groups.service';
import { of } from 'rxjs';
import { PrismaService } from '../src/prisma/prisma.service';
import { GroupsMetricsService } from '../src/groups.metrics.service';
import { RedisUsersOnlineRepository } from '@common/redis/redis.redisUsersOnlineRepository';
import { RedisPendingNotificationsRepository } from '@common/redis/redis.redisPendingNotificationsRepository';

class PrismaServiceMock {
    group = {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
    };
    groupMember = {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
    };
    $transaction = jest.fn((callback) => callback(this));
}

class GroupsMetricsServiceMock {
    createGroupDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    listGroupsDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getMembershipDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getMembershipListDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    leaveGroupDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    removeMemberDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    addMemberDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    getGroupNameDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };
    validateUsersDurationSeconds = { startTimer: jest.fn(() => jest.fn()) };

    recordCreateGroup = jest.fn();
    recordListGroups = jest.fn();
    recordGetMembership = jest.fn();
    recordGetMembershipList = jest.fn();
    recordLeaveGroup = jest.fn();
    recordRemoveMember = jest.fn();
    recordAddMember = jest.fn();
    recordGetGroupName = jest.fn();
    recordValidateUsers = jest.fn();
}

class RedisUsersOnlineRepositoryMock {}
class RedisPendingNotificationsRepositoryMock {
    addGroupNotification = jest.fn();
}

const RedisClientProxyMock = {
    send: jest.fn().mockReturnValue(of([])),
};

describe('GroupsService', () => {
    let service: GroupsService;
    let prisma: PrismaServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GroupsService,
                { provide: PrismaService, useClass: PrismaServiceMock },
                { provide: 'REDIS_SERVICE', useValue: RedisClientProxyMock },
                { provide: GroupsMetricsService, useClass: GroupsMetricsServiceMock },
                { provide: RedisUsersOnlineRepository, useClass: RedisUsersOnlineRepositoryMock },
                { provide: RedisPendingNotificationsRepository, useClass: RedisPendingNotificationsRepositoryMock },
            ],
        }).compile();

        service = module.get<GroupsService>(GroupsService);
        prisma = module.get<PrismaServiceMock>(PrismaService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createGroup', () => {
        it('should throw if group has fewer than two members', async () => {
            await expect(
                service.createGroup({ creatorId: 1, name: 'Solo', memberIds: [] }),
            ).rejects.toThrow('A group must have at least two unique members.');
        });

        it('should create a group and publish it', async () => {
            const mockGroup = {
                id: 1,
                name: 'Test Group',
                creatorId: 1,
                members: [
                    { userId: 1, role: 'OWNER' },
                    { userId: 2, role: 'MEMBER' },
                ],
            };

            jest.spyOn<any, any>(service, '_getUsersByIdsBatch').mockResolvedValue([
                { id: 1 },
                { id: 2 },
            ]);

            prisma.group.create.mockResolvedValue(mockGroup);
            jest.spyOn<any, any>(service, '_publishToRedis').mockResolvedValue(undefined);

            const result = await service.createGroup({
                creatorId: 1,
                name: 'Test Group',
                memberIds: [2],
            });

            expect(prisma.group.create).toHaveBeenCalledTimes(1);
            expect(result).toEqual(mockGroup);
            expect(service['metrics'].recordCreateGroup).toHaveBeenCalledWith('success');
            expect(service['metrics'].createGroupDurationSeconds.startTimer).toHaveBeenCalled();
        });
    });
});
