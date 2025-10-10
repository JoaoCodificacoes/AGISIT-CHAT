import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GroupsService } from './groups.service';
import {CreateGroupDto} from "@common/dtos/create-group.dto";

@Controller()
export class GroupsController {

    constructor(private groupsService: GroupsService) {}

    @MessagePattern({ cmd: 'groups:create_group' })
    async createGroup(
        @Payload() data: { creatorId: number; group: CreateGroupDto }
    ) {
        const { creatorId, group } = data;
        return await this.groupsService.createGroup(creatorId, group);
    }

    @MessagePattern({ cmd: 'groups:list_groups' })
    async listGroups(@Payload() data: { userId: number }) {
        return await this.groupsService.listGroups(data.userId);
    }

    @MessagePattern({ cmd: 'groups:get_membership' })
    async getMembership(@Payload() data: { groupId: number; userId: number }) {
        return await this.groupsService.getMembership(data.groupId, data.userId);
    }

    @MessagePattern({ cmd: 'groups:leave_group' })
    async leaveGroup(@Payload() data: { groupId: number; userId: number }) {
        return await this.groupsService.leaveGroup(data.groupId, data.userId);
    }

    @MessagePattern({ cmd: 'groups:remove_member' })
    async removeMember(@Payload() data: { groupId: number; userId: number; removerId: number }) {
        return await this.groupsService.removeMember(data.groupId, data.userId, data.removerId);
    }

    @MessagePattern({ cmd: 'groups:add_member' })
    async addMember(@Payload() data: { groupId: number; userIds: number[]; adderId: number }) {
        return await this.groupsService.addMember(data.groupId, data.userIds, data.adderId);
    }

    @MessagePattern({ cmd: 'groups:get_membership_list' })
    async getMembershipList(@Payload() data: { groupId: number }) {
        return await this.groupsService.getMembershipList(data.groupId);
    }



}