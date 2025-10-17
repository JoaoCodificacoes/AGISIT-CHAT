import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { ContactsService } from './contacts.service';
import { ContactDto } from '@common/dtos/contact.dto';
import {ContactsMetricsService} from "./contacts.metrics.service";

@Controller()
export class ContactsController {
    private readonly logger = new Logger(ContactsController.name);

    constructor(
        private readonly contactsService: ContactsService,
        private readonly metricsService: ContactsMetricsService,
    ) {}

    @MessagePattern({ cmd: 'contacts:list_contacts'})
    async listContacts(@Payload() data: { userId: number }) {
        this.logger.log(`Received list_contacts for userId: ${data.userId}`);
        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:list_contacts' });

        try {
            const result = await this.contactsService.list(data.userId);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        }
        catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }
    }

    @MessagePattern({ cmd: 'contacts:add_contact' })
    async addContact(@Payload() data: { userId: number; email: string }) {
        this.logger.log(`Received add_contact for userId: ${data.userId}, email: ${data.email}`);
        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:add_contact' });
        try {
            const result = await this.contactsService.add(data.userId, data.email);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }


    }

    @MessagePattern({ cmd: 'contacts:remove_contact' })
    async removeContact(@Payload() data: { userId: number; id: number }) {
        this.logger.log(`Received remove_contact for userId: ${data.userId}, contactId: ${data.id}`);
        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:remove_contact' });
        try {
            const result = await this.contactsService.remove(data.userId, data.id);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }
    }

    @MessagePattern({ cmd: 'contacts:find_contact_by_id'})
    async findById(@Payload() data: { id: number }) {
        this.logger.log(`Received find_contact_by_id for id: ${data.id}`);

        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:find_contact_by_id' });

        try {
            const result = await this.contactsService.findById(data.id);
            stopTimer && stopTimer({ status: 'success' });
            if (!result) {
                return null;
            }

            const dto = new ContactDto();
            dto.id = result.id;
            dto.userAId = result.userAId;
            dto.userBId = result.userBId;

            return dto;
        }
        catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }
    }

    @MessagePattern({ cmd: 'contacts:resolve_user_ids' })
    async resolveContactIds(
        @Payload() data: { requestingUserId: number; contactIds: number[] },
    ) {
        this.logger.log(`[ContactsController] Resolving contact IDs for user ${data.requestingUserId}: ${JSON.stringify(data.contactIds)}`);

        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:resolve_user_ids' });

        try {
            const result = await this.contactsService.resolveContactIdsToUserIds(
                data.requestingUserId,
                data.contactIds,
            );
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }
    }

    @MessagePattern({ cmd: 'contacts:get_contact_other_email' })
    async getContactOtherEmail(@Payload() data: { contactId: number; userId: number }) {
        this.logger.log(`Received get_contact_other_email for contactId: ${data.contactId}, userId: ${data.userId}`);

        const stopTimer = (this.metricsService as any).rpcRequestDuration?.startTimer({ cmd: 'contacts:get_contact_other_email' });

        try {
            const result = await this.contactsService.getContactOtherEmail(data.contactId, data.userId);
            stopTimer && stopTimer({ status: 'success' });
            return result;
        } catch (error) {
            stopTimer && stopTimer({ status: 'failure' });
            throw error;
        }
    }
}