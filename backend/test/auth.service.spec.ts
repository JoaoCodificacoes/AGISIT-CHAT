import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../src/auth/auth.service';
import { UsersService } from '../src/users/users.service';
import { JwtService } from '@nestjs/jwt';

// Mock bcrypt.compare
jest.mock('bcrypt', () => ({
  compare: jest.fn(async (a: string, b: string) => a === b),
}));

class UsersServiceMock {
  create = jest.fn();
  findByEmail = jest.fn();
}

class JwtServiceMock {
  signAsync = jest.fn(async () => 'token123');
}

describe('AuthService', () => {
  let service: AuthService;
  let users: UsersServiceMock;
  let jwt: JwtServiceMock;

  beforeEach(() => {
    process.env.JWT_SECRET = 'testsecret';
    users = new UsersServiceMock();
    jwt = new JwtServiceMock();
    service = new AuthService(users as unknown as UsersService, jwt as unknown as JwtService);
  });

  describe('register', () => {
    it('delegates to UsersService.create and returns created user', async () => {
      const created = { id: 1, email: 'a@a.com' };
      users.create.mockResolvedValue(created);
      await expect(service.register('a@a.com', 'pass')).resolves.toBe(created);
      expect(users.create).toHaveBeenCalledWith('a@a.com', 'pass');
    });
  });

  describe('login', () => {
    it('returns access_token on successful credentials', async () => {
      users.findByEmail.mockResolvedValue({ id: 7, email: 'a@a.com', password: 'pass' });
      await expect(service.login('a@a.com', 'pass')).resolves.toEqual({ access_token: 'token123' });
      expect(jwt.signAsync).toHaveBeenCalled();
    });

    it('throws UnauthorizedException when user not found', async () => {
      users.findByEmail.mockResolvedValue(null);
      await expect(service.login('no@a.com', 'x')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('throws UnauthorizedException when password mismatch', async () => {
      users.findByEmail.mockResolvedValue({ id: 1, email: 'a@a.com', password: 'correct' });
      await expect(service.login('a@a.com', 'wrong')).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
