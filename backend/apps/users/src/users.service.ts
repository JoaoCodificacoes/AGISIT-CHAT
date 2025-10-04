import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(email: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email already registered');
    const hash = await bcrypt.hash(password, 10);
    return this.prisma.user.create({ data: { email, password: hash }, select: { id: true, email: true } });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: number) {
    return this.prisma.user.findUnique({ where: { id } });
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
