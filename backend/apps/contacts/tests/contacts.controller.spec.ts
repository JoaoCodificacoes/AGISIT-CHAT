import { Test, TestingModule } from '@nestjs/testing';
import { ContactsController } from '../src/contacts.controller';
import { ContactDto } from '@common/dtos/contact.dto';

class ContactsServiceMock {
    list = jest.fn();
    add = jest.fn();
    remove = jest.fn();
    findById = jest.fn();
    resolveContactIdsToUserIds = jest.fn();
    getContactOtherEmail = jest.fn();
}

class ContactsMetricsServiceMock {
    rpcRequestDuration = {
        startTimer: jest.fn().mockReturnValue(jest.fn()),
    };
}

describe('ContactsController', () => {
    let controller: ContactsController;
    let contactsService: ContactsServiceMock;
    let metricsService: ContactsMetricsServiceMock;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [ContactsController],
            providers: [
                { provide: require('../src/contacts.service').ContactsService, useClass: ContactsServiceMock },
                { provide: require('../src/contacts.metrics.service').ContactsMetricsService, useClass: ContactsMetricsServiceMock },
            ],
        }).compile();

        controller = module.get<ContactsController>(ContactsController);
        contactsService = module.get(require('../src/contacts.service').ContactsService);
        metricsService = module.get(require('../src/contacts.metrics.service').ContactsMetricsService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    // -------------------
    // listContacts
    // -------------------
    it('listContacts should return result and record success', async () => {
        const mockResult = [{ id: 1, email: 'a@b.c' }];
        contactsService.list.mockResolvedValue(mockResult);

        const result = await controller.listContacts({ userId: 1 });

        expect(contactsService.list).toHaveBeenCalledWith(1);
        expect(metricsService.rpcRequestDuration.startTimer).toHaveBeenCalledWith({ cmd: 'contacts:list_contacts' });
        expect(result).toEqual(mockResult);
    });

    it('listContacts should handle errors and record failure', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.list.mockRejectedValue(new Error('fail'));

        await expect(controller.listContacts({ userId: 1 })).rejects.toThrow('fail');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // addContact
    // -------------------
    it('addContact should call service and return result', async () => {
        const mockResult = { id: 2, email: 'b@c.d' };
        contactsService.add.mockResolvedValue(mockResult);

        const result = await controller.addContact({ userId: 1, email: 'b@c.d' });

        expect(contactsService.add).toHaveBeenCalledWith(1, 'b@c.d');
        expect(result).toEqual(mockResult);
    });

    it('addContact should handle failure', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.add.mockRejectedValue(new Error('bad'));

        await expect(controller.addContact({ userId: 1, email: 'x@y.z' })).rejects.toThrow('bad');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // removeContact
    // -------------------
    it('removeContact should call service and return result', async () => {
        const mockResult = { removed: true };
        contactsService.remove.mockResolvedValue(mockResult);

        const result = await controller.removeContact({ userId: 1, id: 10 });

        expect(contactsService.remove).toHaveBeenCalledWith(1, 10);
        expect(result).toEqual(mockResult);
    });

    it('removeContact should handle failure', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.remove.mockRejectedValue(new Error('oops'));

        await expect(controller.removeContact({ userId: 1, id: 10 })).rejects.toThrow('oops');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // findById
    // -------------------
    it('findById should return ContactDto when found', async () => {
        const contact = { id: 1, userAId: 1, userBId: 2 };
        contactsService.findById.mockResolvedValue(contact);

        const result = await controller.findById({ id: 1 });

        expect(contactsService.findById).toHaveBeenCalledWith(1);
        expect(result).toBeInstanceOf(ContactDto);
        expect(result).toMatchObject({ id: 1, userAId: 1, userBId: 2 });
    });

    it('findById should return null when contact not found', async () => {
        contactsService.findById.mockResolvedValue(null);

        const result = await controller.findById({ id: 999 });

        expect(result).toBeNull();
    });

    it('findById should handle errors', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.findById.mockRejectedValue(new Error('DB fail'));

        await expect(controller.findById({ id: 1 })).rejects.toThrow('DB fail');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // resolveContactIds
    // -------------------
    it('resolveContactIds should call service and return result', async () => {
        const mockResult = [2, 3];
        contactsService.resolveContactIdsToUserIds.mockResolvedValue(mockResult);

        const result = await controller.resolveContactIds({ requestingUserId: 1, contactIds: [10, 11] });

        expect(contactsService.resolveContactIdsToUserIds).toHaveBeenCalledWith(1, [10, 11]);
        expect(result).toEqual(mockResult);
    });

    it('resolveContactIds should handle errors', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.resolveContactIdsToUserIds.mockRejectedValue(new Error('fail'));

        await expect(controller.resolveContactIds({ requestingUserId: 1, contactIds: [] })).rejects.toThrow('fail');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });

    // -------------------
    // getContactOtherEmail
    // -------------------
    it('getContactOtherEmail should call service and return result', async () => {
        const mockResult = 'other@x.com';
        contactsService.getContactOtherEmail.mockResolvedValue(mockResult);

        const result = await controller.getContactOtherEmail({ contactId: 10, userId: 1 });

        expect(contactsService.getContactOtherEmail).toHaveBeenCalledWith(10, 1);
        expect(result).toEqual(mockResult);
    });

    it('getContactOtherEmail should handle errors', async () => {
        const stopTimerMock = jest.fn();
        metricsService.rpcRequestDuration.startTimer.mockReturnValue(stopTimerMock);
        contactsService.getContactOtherEmail.mockRejectedValue(new Error('network error'));

        await expect(controller.getContactOtherEmail({ contactId: 10, userId: 1 })).rejects.toThrow('network error');
        expect(stopTimerMock).toHaveBeenCalledWith({ status: 'failure' });
    });
});
