import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MessagesService } from './messages.service';
import { MessagesMetricsService } from './messages.metrics.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesDto } from './dto/list-messages.dto';

@Controller()
export class MessagesController {
    constructor(private messages: MessagesService, private readonly metrics: MessagesMetricsService) {}

    @MessagePattern({ cmd: 'messages:send_message' })
    async sendMessage(@Payload() data: CreateMessageDto) {
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'messages:send_message' });
        try {
            const res = await this.messages.create(data);
            stopTimer && stopTimer({ status: 'success' });
            return res;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }

    @MessagePattern({ cmd: 'messages:list_messages' })
    async listMessages(@Payload() data: ListMessagesDto) {
        const stopTimer = (this.metrics as any).rpcRequestDuration?.startTimer({ cmd: 'messages:list_messages' });
        try {
            const res = await this.messages.list(data);
            stopTimer && stopTimer({ status: 'success' });
            return res;
        } catch (e) {
            stopTimer && stopTimer({ status: 'failure' });
            throw e;
        }
    }
}
