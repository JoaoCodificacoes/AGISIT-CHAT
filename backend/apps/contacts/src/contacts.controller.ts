import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ContactsService } from './contacts.service';

@Controller()
export class ContactsController {
    constructor(private readonly contactsService: ContactsService) {}

    @MessagePattern({ cmd: 'list' })
    listContacts(@Payload() data: { userId: number }) {
        return this.contactsService.list(data.userId);
    }

    @MessagePattern({ cmd: 'add' })
    addContact(@Payload() data: { userId: number; email: string }) {
        return this.contactsService.add(data.userId, data.email);
    }

    @MessagePattern({ cmd: 'remove' })
    removeContact(@Payload() data: { userId: number; id: number }) {
        return this.contactsService.remove(data.userId, data.id);
    }

    @MessagePattern({ cmd: 'get_contact_by_id' })
    getContact(@Payload() data: { contactId: number }){
        return this.contactsService.get(data.contactId)
    }
}
