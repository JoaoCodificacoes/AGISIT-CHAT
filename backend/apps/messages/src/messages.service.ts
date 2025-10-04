import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class MessagesService {
    constructor(
        private prisma: PrismaService,
        @Inject('CONTACTS_SERVICE') private readonly contactsClient: ClientProxy,
    ) {}

    private async validateContact(userId: number, contactId: number) {
        const contact = await firstValueFrom(
            this.contactsClient.send({ cmd: 'find_by_id' }, { id: contactId }),
        );

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            throw new NotFoundException('Contact not found');
        }

        return contact;
    }

    async create(userId: number, contactId: number, content: string) {
        //TODO validar o contacto sempre q mando uma msg eh crazy, se tou num chat ta valido, dps ver isto
        await this.validateContact(userId, contactId);

        const msg = await this.prisma.message.create({
            data: { senderId: userId, contactId, content },
            select: { id: true, senderId: true, contactId: true, content: true, createdAt: true },
        });

        return msg;
    }

    async list(userId: number, contactId: number) {
        await this.validateContact(userId, contactId);

        return this.prisma.message.findMany({
            where: { contactId },
            orderBy: { createdAt: 'asc' },
            select: { id: true, senderId: true, contactId: true, content: true, createdAt: true },
        });
    }
}
