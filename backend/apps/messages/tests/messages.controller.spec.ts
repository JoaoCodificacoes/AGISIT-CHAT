import { Test, TestingModule } from '@nestjs/testing';
import { MessagesController } from '../src/messages.controller';
import { MessagesService } from '../src/messages.service';
import { MessagesMetricsService } from '../src/messages.metrics.service';
import { CreateMessageDto } from '../src/dto/create-message.dto';
import { ListMessagesDto } from '../src/dto/list-messages.dto';

class MessagesServiceMock {
    create = jest.fn();
    list = jest.fn();
}

class MessagesMetricsServiceMock {
    rpcRequestDuration = {
        startTimer: jest.fn().mockReturnValue(jest.fn()),
    };
}

describe('MessagesController', () => {
    let controller: MessagesController;
    let messagesService: MessagesServiceMock;
    let metricsService: MessagesMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [MessagesController],
            providers: [
                { provide: MessagesService, useClass: MessagesServiceMock },
                { provide: MessagesMetricsService, useClass: MessagesMetricsServiceMock },
            ],
        }).compile();

        controller = module.get<MessagesController>(MessagesController);
        messagesService = module.get(MessagesService);
        metricsService = module.get(MessagesMetricsService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    // -------------------
    // sendMessage
    // -------------------
    it('sendMessage should call service and return result', async () => {
        const createMessageDto: CreateMessageDto = {
            userId: 1,
            contactId: 2,
            content: 'Hello',
        };
        const mockResult = { id: 1, userId: 1, contactId: 2, content: 'Hello', createdAt: new Date() };
        messagesService.create.mockResolvedValue(mockResult);

        const result = await controller.sendMessage(createMessageDto);

        expect(messagesService.create).toHaveBeenCalledWith(createMessageDto);
        expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'messages:send_message' });
        expect(result).toEqual(mockResult);
    });

    it('sendMessage should handle errors and record failure', async () => {
        const createMessageDto: CreateMessageDto = {
            userId: 1,
            contactId: 2,
            content: 'Hello',
        };
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        messagesService.create.mockRejectedValue(new Error('create failed'));

        await expect(controller.sendMessage(createMessageDto)).rejects.toThrow('create failed');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // listMessages
    // -------------------
    it('listMessages should call service and return result', async () => {
        const listMessagesDto: ListMessagesDto = { userId: 1 };
        const mockResult = [
            { id: 1, userId: 1, contactId: 2, content: 'Hello', createdAt: new Date() },
        ];
        messagesService.list.mockResolvedValue(mockResult);

        const result = await controller.listMessages(listMessagesDto);

        expect(messagesService.list).toHaveBeenCalledWith(listMessagesDto);
        expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'messages:list_messages' });
        expect(result).toEqual(mockResult);
    });

    it('listMessages should handle errors and record failure', async () => {
        const listMessagesDto: ListMessagesDto = { userId: 1 };
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        messagesService.list.mockRejectedValue(new Error('list failed'));

        await expect(controller.listMessages(listMessagesDto)).rejects.toThrow('list failed');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });
});