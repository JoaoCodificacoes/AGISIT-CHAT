import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { ContactsService } from './contacts.service';
import { ContactDto } from '@common/dtos/contact.dto';

@Controller()
export class ContactsController {
    private readonly logger = new Logger(ContactsController.name);

    constructor(private readonly contactsService: ContactsService) {}

    @MessagePattern({ cmd: 'contacts:list_contacts'})
    async listContacts(@Payload() data: { userId: number }) {
        this.logger.log(`Received list_contacts for userId: ${data.userId}`);

        return await this.contactsService.list(data.userId);
    }

    @MessagePattern({ cmd: 'contacts:add_contact' })
    async addContact(@Payload() data: { userId: number; email: string }) {
        this.logger.log(`Received add_contact for userId: ${data.userId}, email: ${data.email}`);

        return await this.contactsService.add(data.userId, data.email);
    }

    @MessagePattern({ cmd: 'contacts:remove_contact' })
    async removeContact(@Payload() data: { userId: number; id: number }) {
        this.logger.log(`Received remove_contact for userId: ${data.userId}, contactId: ${data.id}`);
        return await this.contactsService.remove(data.userId, data.id);
    }

    @MessagePattern({ cmd: 'contacts:find_contact_by_id'})
    async findById(@Payload() data: { id: number }) {
        this.logger.log(`Received find_contact_by_id for id: ${data.id}`);

        const contact = await this.contactsService.findById(data.id);

        if (!contact) {
            return null;
        }

        const dto = new ContactDto();
        dto.id = contact.id;
        dto.userAId = contact.userAId;
        dto.userBId = contact.userBId;

        return dto;
    }

    @MessagePattern({ cmd: 'contacts:resolve_user_ids' })
    async resolveContactIds(
        @Payload() data: { requestingUserId: number; contactIds: number[] },
    ) {
        this.logger.log(
            `[ContactsController] Resolving contact IDs for user ${data.requestingUserId}: ${JSON.stringify(data.contactIds)}`,
        );

        return await this.contactsService.resolveContactIdsToUserIds(
            data.requestingUserId,
            data.contactIds,
        );
    }
}