import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from "@common/dtos/create-group.dto";
import {GroupsMetricsService} from "./groups.metrics.service";

@Controller()
export class GroupsController {
    private readonly logger = new Logger(GroupsController.name);

    constructor(
        private groupsService: GroupsService,
        private readonly metrics: GroupsMetricsService,
    ) {}

    @MessagePattern({ cmd: 'groups:create_group' })
    async createGroup(@Payload() data: CreateGroupDto) {
        this.logger.log(`groups:create_group payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:create_group' });

        try {
            const result = await this.groupsService.createGroup(data);
            this.logger.log(`groups:create_group result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:list_groups' })
    async listGroups(@Payload() data: { userId: number }) {
        this.logger.log(`groups:list_groups payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:list_groups' });

        try {
            const result = await this.groupsService.listGroups(data.userId);
            this.logger.log(`groups:list_groups result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:get_membership' })
    async getMembership(@Payload() data: { groupId: number; userId: number }) {
        this.logger.log(`groups:get_membership payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:get_membership' });

        try {
            const result = await this.groupsService.getMembership(data.groupId, data.userId);
            this.logger.log(`groups:get_membership result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:leave_group' })
    async leaveGroup(@Payload() data: { groupId: number; userId: number }) {
        this.logger.log(`groups:leave_group payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:leave_group' });

        try {
            const result = await this.groupsService.leaveGroup(data.groupId, data.userId);
            this.logger.log(`groups:leave_group result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:remove_member' })
    async removeMember(@Payload() data: { groupId: number; userId: number; removerId: number }) {
        this.logger.log(`groups:remove_member payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:remove_member' });

        try {
            const result = await this.groupsService.removeMember(data.groupId, data.userId, data.removerId);
            this.logger.log(`groups:remove_member result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:add_member' })
    async addMember(@Payload() data: { groupId: number; userIds: number[]; adderId: number }) {
        this.logger.log(`groups:add_member payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:add_member' });

        try {
            const result = await this.groupsService.addMember(data.groupId, data.userIds, data.adderId);
            this.logger.log(`groups:add_member result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:get_membership_list' })
    async getMembershipList(@Payload() data: { groupId: number }) {
        this.logger.log(`groups:get_membership_list payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:get_membership_list' });

        try {
            const result = await this.groupsService.getMembershipList(data.groupId);
            this.logger.log(`groups:get_membership_list result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'groups:get_group_name' })
    async getGroupName(@Payload() data: { groupId: number }) {
        this.logger.log(`groups:get_group_name payload: ${JSON.stringify(data)}`);
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'groups:get_group_name' });

        try {
            const result = await this.groupsService.getGroupName(data.groupId);
            this.logger.log(`groups:get_group_name result: ${JSON.stringify(result)}`);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }

    }
}
