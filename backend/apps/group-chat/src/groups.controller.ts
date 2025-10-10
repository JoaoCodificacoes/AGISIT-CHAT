import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GroupsService } from './groups.service';

@Controller()
export class GroupsController {

    constructor(private groupsService: GroupsService) {}

    @MessagePattern({ cmd: 'groups:create_group' })
    async createGroup(
        @Payload() data: { creatorId: number; name: string; description?: string; memberIds: number[] }
    ) {
        return await this.groupsService.createGroup(data.creatorId, data);
    }

    @MessagePattern({ cmd: 'groups:list_groups' })
    async listGroups(@Payload() data: { userId: number }) {
        return await this.groupsService.listGroups(data.userId);
    }

    @MessagePattern({ cmd: 'groups:get_membership' })
    async getMembership(@Payload() data: { groupId: number; userId: number }) {
        return await this.groupsService.getMembership(data.groupId, data.userId);
    }
}