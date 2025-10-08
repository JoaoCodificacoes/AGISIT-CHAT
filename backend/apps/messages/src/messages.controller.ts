import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MessagesService } from './messages.service';

@Controller()
export class MessagesController {
    constructor(private messages: MessagesService) {}

    @MessagePattern({ cmd: 'messages:send_message' })
    async sendMessage(@Payload() data: { userId: number; contactId: number; content: string }) {
        return await this.messages.create(data.userId, data.contactId, data.content);
    }

    @MessagePattern({ cmd: 'messages:list_messages' })
    async listMessages(@Payload() data: { userId: number; contactId: number }) {

        return await this.messages.list(data.userId, data.contactId);
    }
}