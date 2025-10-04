import {Inject, Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from './prisma/prisma.service';
import {ClientProxy} from '@nestjs/microservices';
import {firstValueFrom} from 'rxjs';
import {ContactDto} from "@common/dtos/contact.dto";


@Injectable()
export class MessagesService {
  constructor(
        private prisma: PrismaService,
    @Inject('CONTACTS_SERVICE') private readonly contactsClient: ClientProxy,
  ) {}

    async getContactById(contactId: number) : Promise<ContactDto> {
        return firstValueFrom(
            this.contactsClient.send({ cmd: 'find_by_id' }, { id: contactId }),
        );

    }

  async create(userId: number, contactId: number, content: string) {
    // Verify the user participates in the contact (pair)
    const contact = await this.getContactById(contactId)
    if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
      throw new NotFoundException('Contact not found');
    }

    return await this.prisma.message.create({
        data: {senderId: userId, contactId, content},
        select: {id: true, senderId: true, contactId: true, content: true, createdAt: true},
    });
  }

  async list(userId: number, contactId: number) {
    // Verify the user participates in the contact (pair)
    const contact = await this.getContactById(contactId)
    if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
      throw new NotFoundException('Contact not found');
    }

    return this.prisma.message.findMany({
      where: { contactId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, senderId: true, contactId: true, content: true, createdAt: true },
    });
  }
}
