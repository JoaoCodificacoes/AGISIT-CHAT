import {ConflictException, Inject, Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from './prisma/prisma.service';
import {firstValueFrom} from "rxjs";
import {UserDto} from "@common/dtos/user.dto";

@Injectable()
export class ContactsService {
  constructor(
      private prisma: PrismaService,
      @Inject('REDIS_SERVICE') private readonly redisService: any,
  ) {}


  private async getUserByUserId(userId: number): Promise<UserDto | null> {
      return firstValueFrom(
          this.redisService.send({ cmd: 'users:find_user_by_id' }, { id: userId }),
      );
  }

  private async getUserByEmail(email: string): Promise<UserDto| null > {
      return firstValueFrom(
          this.redisService.send({ cmd: 'users:find_user_by_email' }, { email }),
      );
  }

    async list(userId: number) {
        const pairs = await this.prisma.contact.findMany({
            where: { OR: [{ userAId: userId }, { userBId: userId }] },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true,
                userAId: true,
                userBId: true,
            },
        });

        // Enrich with emails from Users service
        const enriched = await Promise.all(
            pairs.map(async (p) => {
                const otherId = p.userAId === userId ? p.userBId : p.userAId;
                const otherUser = await this.getUserByUserId(otherId);
                if (!otherUser) {
                    throw new NotFoundException('User not found');
                }

                return {
                    id: p.id,
                    email: otherUser.email,
                    createdAt: p.createdAt,
                };
            }),
        );

        return enriched;
    }

    async add(userId: number, email: string) {
        const targetUser = await this.getUserByEmail(email);
        const user = await this.getUserByUserId(userId);

        if (!targetUser) {
            throw new NotFoundException('Target email is not registered');
        }
        if (!user) {
            throw new NotFoundException('User not found');
        }
        if (targetUser.id === userId) {
            throw new ConflictException('Cannot add yourself as a contact');
        }

        const a = Math.min(userId, targetUser.id);
        const b = Math.max(userId, targetUser.id);

        try {
            const c = await this.prisma.contact.create({
                data: { userAId: a, userBId: b },
                select: { id: true, createdAt: true, userAId: true, userBId: true },
            });

            return {
                id: c.id,
                email: userId === c.userAId ? targetUser.email : user.email,
                createdAt: c.createdAt,
            };
        } catch (e: any) {
            if (e?.code === 'P2002') {
                const existing = await this.prisma.contact.findFirst({
                    where: { userAId: a, userBId: b },
                    select: { id: true, createdAt: true, userAId: true, userBId: true },
                });

                if (!existing) {
                    throw new Error('Contact not found after creation');
                }
                return {
                    id: existing.id,
                    email: userId === existing.userAId ? targetUser.email : user.email,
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

  async findById(id: number) {
      return this.prisma.contact.findUnique({
          where: { id },
          select: {
              id: true,
              createdAt: true,
              userAId: true,
              userBId: true,
          },
      });
  }

}
