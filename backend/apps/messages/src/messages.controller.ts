import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesDto } from './dto/list-messages.dto';

@Controller()
export class MessagesController {
    constructor(private messages: MessagesService) {}

    @MessagePattern({ cmd: 'messages:send_message' })
    async sendMessage(@Payload() data: CreateMessageDto) {
        return await this.messages.create(data);
    }

    @MessagePattern({ cmd: 'messages:list_messages' })
    async listMessages(@Payload() data: ListMessagesDto) {
        return await this.messages.list(data);
    }
}
