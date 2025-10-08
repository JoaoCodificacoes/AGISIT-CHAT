import {
    ConflictException,
    Inject,
    Injectable,
    NotFoundException,
    HttpStatus, // Import HttpStatus for status codes
    Logger // Add Logger for better debugging
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices'; // 🎯 Import RpcException
import { PrismaService } from './prisma/prisma.service';
import { firstValueFrom } from "rxjs";
import { UserDto } from "@common/dtos/user.dto";

@Injectable()
export class ContactsService {
    private readonly logger = new Logger(ContactsService.name);

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy, // Use ClientProxy type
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
                    this.logger.error(`User service failed to find user ID: ${otherId}`);
                    throw new RpcException({
                        message: `User with ID ${otherId} not found.`,
                        statusCode: HttpStatus.NOT_FOUND,
                    });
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
            this.logger.warn(`Add contact failed: Target email ${email} not registered.`);
            throw new RpcException({
                message: 'Target email is not registered',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (!user) {
            this.logger.error(`Add contact failed: Source user ID ${userId} not found.`);
            throw new RpcException({
                message: 'User not found',
                statusCode: HttpStatus.NOT_FOUND,
            });
        }
        if (targetUser.id === userId) {
            this.logger.warn(`Add contact failed: User attempted to add self.`);

            throw new RpcException({
                message: 'Cannot add yourself as a contact',
                statusCode: HttpStatus.CONFLICT,
            });
        }

        const a = Math.min(userId, targetUser.id);
        const b = Math.max(userId, targetUser.id);

        try {
            // ... (Prisma create logic remains the same)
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
                this.logger.warn(`Add contact failed: Contact already exists.`);

                const existing = await this.prisma.contact.findFirst({
                    where: { userAId: a, userBId: b },
                    select: { id: true, createdAt: true, userAId: true, userBId: true },
                });

                if (!existing) {
                    this.logger.error('P2002 error, but existing contact not found.', e);
                    throw new RpcException({
                        message: 'Contact already exists, but retrieval failed.',
                        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                    });
                }


                return {
                    id: existing.id,
                    email: userId === existing.userAId ? targetUser.email : user.email,
                    createdAt: existing.createdAt,
                };
            }

            this.logger.error('Unhandled database error during add contact:', e);
            throw new RpcException({
                message: e.message || 'Database operation failed',
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }
    }


    async remove(userId: number, contactId: number) {
        const contact = await this.prisma.contact.findUnique({
            where: { id: contactId },
            select: { id: true, userAId: true, userBId: true },
        });

        if (!contact || (contact.userAId !== userId && contact.userBId !== userId)) {
            this.logger.warn(`Remove contact failed: ID ${contactId} not found or not owned by ${userId}.`);

            throw new RpcException({
                message: 'Contact not found or not owned by the user',
                statusCode: HttpStatus.NOT_FOUND,
            });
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