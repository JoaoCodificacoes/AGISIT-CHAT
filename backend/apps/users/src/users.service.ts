import { Injectable, Logger, HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
    private readonly logger = new Logger(UsersService.name);

    constructor(private prisma: PrismaService) {}

    async create(email: string, password: string) {
        this.logger.log(`Attempting to create user: ${email}`);

        const existing = await this.prisma.user.findUnique({ where: { email } });

        if (existing) {
            this.logger.warn(`User creation failed: Email already registered (${email})`);

            throw new RpcException({
                message: 'Email already registered',
                statusCode: HttpStatus.CONFLICT
            });
        }

        const hash = await bcrypt.hash(password, 10);

        const newUser = await this.prisma.user.create({
            data: { email, password: hash },
            select: { id: true, email: true }
        });

        this.logger.log(`User created successfully with ID: ${newUser.id}`);
        return newUser;
    }

    async findByEmail(email: string) {
        return this.prisma.user.findUnique({ where: { email } });
    }

    async findById(id: number) {
        return this.prisma.user.findUnique({ where: { id } });
    }


    async findManyByIds(ids: number[]) {
        if (!ids || ids.length === 0) {
            return [];
        }
        return this.prisma.user.findMany({
            where: { id: { in: ids } },
        });
    }
    async findEmailById(id: number): Promise<string | null> {
        const res = await this.prisma.user.findUnique({ where: { id }, select: { email: true } });
        return res?.email ?? null;
    }

    async findIdByEmail(email: string): Promise<number | null> {
        const res = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
        return res?.id ?? null;
    }
}