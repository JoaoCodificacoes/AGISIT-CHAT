import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ContactsService } from './contacts.service';
import {ContactDto} from "@common/dtos/contact.dto";

@Controller()
export class ContactsController {
    constructor(private readonly contactsService: ContactsService) {}

    @MessagePattern({ cmd: 'contacts:list_contacts'})
    listContacts(@Payload() data: { userId: number }) {
        return this.contactsService.list(data.userId);
    }

    @MessagePattern({ cmd: 'contacts:add_contact' })
    addContact(@Payload() data: { userId: number; email: string }) {
        return this.contactsService.add(data.userId, data.email);
    }

    @MessagePattern({ cmd: 'contacts:remove_contact' })
    removeContact(@Payload() data: { userId: number; id: number }) {
        return this.contactsService.remove(data.userId, data.id);
    }

    @MessagePattern({ cmd: 'contacts:find_contact_by_id'})
    async findById(@Payload() data: { id: number }) {
        console.log('[Contacts] findById payload:', data);
        console.log('[Contacts] findById id:', data.id);

        const contact = await this.contactsService.findById(data.id);
        if (!contact) return null;

        const dto = new ContactDto();
        dto.id = contact.id;
        dto.userAId = contact.userAId;
        dto.userBId = contact.userBId;

        console.log('[Contacts] ContactDto:', dto);
        return dto;
    }


}
