import { Injectable, Logger, HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { UsersMetricsService } from './users.metrics.service';

export class EmailAlreadyRegisteredException extends RpcException {
    constructor() {
        super({
            message: 'Email already registered',
            code: 'email_already_registered',
            statusCode: HttpStatus.CONFLICT,
        });
        Object.setPrototypeOf(this, EmailAlreadyRegisteredException.prototype);
    }
}

@Injectable()
export class UsersService {
    private readonly logger = new Logger(UsersService.name);

    constructor(private prisma: PrismaService, private readonly metrics: UsersMetricsService) {}

    async create(email: string, password: string) {
        this.logger.log(`Attempting to create user: ${email}`);
        const stopTimer = this.metrics.createUserDurationSeconds.startTimer({ status: 'failure' });
        try {
            const existing = await this.prisma.user.findUnique({ where: { email } });

            if (existing) {
                this.logger.warn(`User creation failed: Email already registered (${email})`);
                throw new EmailAlreadyRegisteredException();
            }

            const hash = await bcrypt.hash(password, 10);

            const newUser = await this.prisma.user.create({
                data: { email, password: hash },
                select: { id: true, email: true }
            });

            this.metrics.recordCreateUser('success');
            stopTimer({ status: 'success' });
            this.logger.log(`User created successfully with ID: ${newUser.id}`);
            return newUser;
        } catch (e) {
            if (e instanceof EmailAlreadyRegisteredException) {
                this.metrics.recordCreateUser('email_conflict');
                stopTimer({ status: 'email_conflict' });
                throw new RpcException({
                    message: 'Email already registered',
                    statusCode: HttpStatus.CONFLICT
                });
            }
            else {
                this.metrics.recordCreateUser('failure');
                stopTimer();
            }
            throw e;
        }
    }

    async findByEmail(email: string) {
        try {
            const res = await this.prisma.user.findUnique({ where: { email } });
            if (!res) {
                this.metrics.recordFindByEmail('not_found');
            } else {
                this.metrics.recordFindByEmail('success');
            }
            return res;
        } catch (e) {
            this.metrics.recordFindByEmail('failure');
            throw e;
        }
    }

    async findById(id: number) {
        try {
            const res = await this.prisma.user.findUnique({ where: { id } });
            if (!res) {
                this.metrics.recordFindById('not_found');
            } else {
                this.metrics.recordFindById('success');
            }
            return res;
        } catch (e) {
            this.metrics.recordFindById('failure');
            throw e;
        }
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
        const res = await this.findById(id);
        return res?.email ?? null;
    }

    async findIdByEmail(email: string): Promise<number | null> {
        const res = await this.findByEmail(email);
        return res?.id ?? null;
    }
}