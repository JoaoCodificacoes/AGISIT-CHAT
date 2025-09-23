import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, contactId: number, content: string) {
    // Verify the user participates in the contact (pair)
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      select: { userAId: true, userBId: true },
    });
    if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
      throw new NotFoundException('Contact not found');
    }

    const msg = await this.prisma.message.create({
      data: { userId, contactId, content },
      select: { id: true, userId: true, contactId: true, content: true, createdAt: true },
    });
    return msg;
  }

  async list(userId: number, contactId: number) {
    // Verify the user participates in the contact (pair)
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      select: { userAId: true, userBId: true },
    });
    if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
      throw new NotFoundException('Contact not found');
    }

    return this.prisma.message.findMany({
      where: { contactId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, userId: true, contactId: true, content: true, createdAt: true },
    });
  }
}
