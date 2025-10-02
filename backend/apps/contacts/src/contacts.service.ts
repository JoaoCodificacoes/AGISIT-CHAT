import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async list(userId: number) {
    const pairs = await this.prisma.contact.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        userAId: true,
        userBId: true,
        userA: { select: { email: true } },
        userB: { select: { email: true } },
      },
    });


    //TODO: fix this
    // @ts-ignore
    return pairs.map(p => ({
      id: p.id,
      email: (p.userAId === userId ? p.userB.email : p.userA.email),
      createdAt: p.createdAt,
    }));
  }

  async add(userId: number, email: string) {
    // Ensure the target email belongs to a registered user before adding as a contact
    const targetUser = await this.prisma.user.findUnique({ where: { email } });
    if (!targetUser) {
      throw new NotFoundException('Target email is not registered');
    }

    if (targetUser.id === userId) {
      throw new ConflictException('Cannot add yourself as a contact');
    }

    const a = Math.min(userId, targetUser.id);
    const b = Math.max(userId, targetUser.id);

    try {
      const c = await this.prisma.contact.create({
        data: { userAId: a, userBId: b },
        select: {
          id: true,
          createdAt: true,
          userAId: true,
          userBId: true,
          userA: { select: { email: true } },
          userB: { select: { email: true } },
        },
      });
      return {
        id: c.id,
        email: (userId === c.userAId ? c.userB.email : c.userA.email),
        createdAt: c.createdAt,
      };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        // Already exists – fetch and return in the same shape
        const existing = await this.prisma.contact.findFirst({
          where: { userAId: a, userBId: b },
          select: {
            id: true,
            createdAt: true,
            userAId: true,
            userBId: true,
            userA: { select: { email: true } },
            userB: { select: { email: true } },
          },
        });
        if (!existing) throw new ConflictException('Contact already exists');
        return {
          id: existing.id,
          email: (userId === existing.userAId ? existing.userB.email : existing.userA.email),
          createdAt: existing.createdAt,
        };
      }
      throw e;
    }
  }

  async remove(userId: number, contactId: number) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      select: { id: true, userAId: true, userBId: true },
    });

    if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
      throw new NotFoundException('Contact not found or not owned by the user');
    }

    await this.prisma.contact.delete({ where: { id: contactId } });

    return { message: 'Contact deleted successfully' };
  }
}
