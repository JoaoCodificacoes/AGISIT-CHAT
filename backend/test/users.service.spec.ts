import { ConflictException } from '@nestjs/common';
import {UsersService} from "../apps/users/src/users.service";


// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn(async (pwd: string) => `hashed:${pwd}`),
}));

class PrismaServiceMock {
  user = {
    findUnique: jest.fn(),
    create: jest.fn(),
  };
}

describe('UsersService', () => {
  let service: UsersService;
  let prisma: PrismaServiceMock;

  beforeEach(() => {
    prisma = new PrismaServiceMock();
    service = new UsersService(prisma as any);
  });

  describe('findByEmail', () => {
    it('returns the user from prisma', async () => {
      const user = { id: 1, email: 'a@a.com', password: 'x' };
      prisma.user.findUnique.mockResolvedValue(user);
      await expect(service.findByEmail('a@a.com')).resolves.toBe(user);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'a@a.com' } });
    });
  });

  describe('create', () => {
    it('throws ConflictException if email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1 });
      await expect(service.create('a@a.com', 'pass')).rejects.toBeInstanceOf(ConflictException);
    });

    it('hashes password and creates user selecting id and email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      const created = { id: 2, email: 'a@a.com' };
      prisma.user.create.mockResolvedValue(created);

      const res = await service.create('a@a.com', 'pass');

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: { email: 'a@a.com', password: 'hashed:pass' },
        select: { id: true, email: true },
      });
      expect(res).toEqual(created);
    });
  });
});
