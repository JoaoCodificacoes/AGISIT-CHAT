import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async list(userId: number) {
    // Cast to any to avoid TS2339 when generated Prisma types are out of sync
    return this.prisma.contact.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, createdAt: true },
    });
  }

  async add(userId: number, email: string) {
    // Ensure the target email belongs to a registered user before adding as a contact
    const targetUser = await this.prisma.user.findUnique({ where: { email } });
    if (!targetUser) {
      throw new NotFoundException('Target email is not registered');
    }

    try {
      const c = await this.prisma.contact.create({
        data: { userId, email },
        select: { id: true, email: true, createdAt: true },
      });
      return c;
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Contact already exists');
      }
      throw e;
    }
  }


  async remove(userId: number, contactId: number) {
      const contact = await this.prisma.contact.findUnique({
          where: { id: contactId },
      });

      if (!contact || contact.userId !== userId) {
          throw new NotFoundException('Contact not found or not owned by the user');
      }

      await this.prisma.contact.delete({
          where: { id: contactId },
      });

      return { message: 'Contact deleted successfully' };
  }

}
