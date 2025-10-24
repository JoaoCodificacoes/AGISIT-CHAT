import { Test, TestingModule } from '@nestjs/testing';
import { GroupsController } from '../src/groups.controller';
import { GroupsService } from '../src/groups.service';
import { GroupsMetricsService } from '../src/groups.metrics.service';

describe('GroupsController', () => {
    let controller: GroupsController;
    let groupsService: jest.Mocked<GroupsService>;
    let metricsService: any;
    let stopTimerMock: jest.Mock;

    beforeEach(async () => {
        stopTimerMock = jest.fn();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [GroupsController],
            providers: [
                {
                    provide: GroupsService,
                    useValue: {
                        createGroup: jest.fn(),
                        listGroups: jest.fn(),
                        getMembership: jest.fn(),
                        leaveGroup: jest.fn(),
                        removeMember: jest.fn(),
                        addMember: jest.fn(),
                        getMembershipList: jest.fn(),
                        getGroupName: jest.fn(),
                    },
                },
                {
                    provide: GroupsMetricsService,
                    useValue: {
                        rpcRequestDuration: {
                            startTimer: jest.fn().mockReturnValue(stopTimerMock),
                        },
                    },
                },
            ],
        }).compile();

        controller = module.get(GroupsController);
        groupsService = module.get(GroupsService);
        metricsService = module.get(GroupsMetricsService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('groups:create_group', () => {
        it('should call groupsService.createGroup and return result', async () => {
            const dto = { creatorId: 1, name: 'Test', memberIds: [2] };
            const now = new Date();
            const mockResult = { id: 1, name: 'Test', creatorId: 1, createdAt: now, updatedAt: now };

            groupsService.createGroup.mockResolvedValue(mockResult);

            const result = await controller.createGroup(dto);

            expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'groups:create_group' });
            expect(groupsService.createGroup).toHaveBeenCalledWith(dto);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockResult);
        });

        it('should stop timer with failure on error', async () => {
            const dto = { creatorId: 1, name: 'Test', memberIds: [2] };
            const error = new Error('create failed');
            groupsService.createGroup.mockRejectedValue(error);

            await expect(controller.createGroup(dto)).rejects.toThrow(error);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
        });
    });

    describe('groups:list_groups', () => {
        it('should list groups successfully', async () => {
            const now = new Date();
            const mockGroups = [{ id: 1, name: 'Test Group', creatorId: 1, createdAt: now, updatedAt: now }];
            groupsService.listGroups.mockResolvedValue(mockGroups);

            const result = await controller.listGroups({ userId: 1 });

            expect(groupsService.listGroups).toHaveBeenCalledWith(1);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockGroups);
        });
    });

    describe('groups:get_membership', () => {
        it('should return membership info', async () => {
            const mockMembership = { groupId: 1, userId: 1, role: 'member', joinedAt: new Date() };
            groupsService.getMembership.mockResolvedValue(mockMembership);

            const result = await controller.getMembership({ groupId: 1, userId: 1 });

            expect(groupsService.getMembership).toHaveBeenCalledWith(1, 1);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockMembership);
        });
    });

    describe('groups:leave_group', () => {
        it('should leave group successfully', async () => {
            const mockResult = { success: true, groupDeleted: false };
            groupsService.leaveGroup.mockResolvedValue(mockResult);

            const result = await controller.leaveGroup({ groupId: 1, userId: 2 });

            expect(groupsService.leaveGroup).toHaveBeenCalledWith(1, 2);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockResult);
        });
    });

    describe('groups:remove_member', () => {
        it('should remove a member successfully', async () => {
            const mockResult = { success: true, groupDeleted: false };
            groupsService.removeMember.mockResolvedValue(mockResult);

            const result = await controller.removeMember({ groupId: 1, userId: 2, removerId: 3 });

            expect(groupsService.removeMember).toHaveBeenCalledWith(1, 2, 3);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockResult);
        });
    });

    describe('groups:add_member', () => {
        it('should add members successfully', async () => {
            const mockResult = { success: true, addedCount: 2 };
            groupsService.addMember.mockResolvedValue(mockResult);

            const result = await controller.addMember({ groupId: 1, userIds: [2, 3], adderId: 1 });

            expect(groupsService.addMember).toHaveBeenCalledWith(1, [2, 3], 1);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockResult);
        });
    });

    describe('groups:get_membership_list', () => {
        it('should return membership list', async () => {
            const now = new Date();
            const mockResult = [
                { userId: 1, groupId: 1, role: 'member', joinedAt: now },
                { userId: 2, groupId: 1, role: 'member', joinedAt: now },
            ];
            groupsService.getMembershipList.mockResolvedValue(mockResult);

            const result = await controller.getMembershipList({ groupId: 1 });

            expect(groupsService.getMembershipList).toHaveBeenCalledWith(1);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toEqual(mockResult);
        });
    });

    describe('groups:get_group_name', () => {
        it('should return group name', async () => {
            groupsService.getGroupName.mockResolvedValue('Test Group');

            const result = await controller.getGroupName({ groupId: 1 });

            expect(groupsService.getGroupName).toHaveBeenCalledWith(1);
            expect(stopTimerMock).toHaveBeenCalledWith({ status: 'success' });
            expect(result).toBe('Test Group');
        });
    });
});