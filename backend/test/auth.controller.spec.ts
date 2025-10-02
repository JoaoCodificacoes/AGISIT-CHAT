import 'reflect-metadata';
import {AuthController} from "../apps/auth/src/auth.controller";
import {AuthService} from "../apps/auth/src/auth.service";

class AuthServiceMock {
  register = jest.fn();
  login = jest.fn();
}

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthServiceMock;

  beforeEach(() => {
    service = new AuthServiceMock();
    controller = new AuthController(service as unknown as AuthService);
  });

  it('register delegates to service', async () => {
    service.register.mockResolvedValue({ id: 1, email: 'a@a.com' });
    const res = await controller.register({ email: 'a@a.com', password: 'x' } as any);
    expect(service.register).toHaveBeenCalledWith('a@a.com', 'x');
    expect(res).toEqual({ id: 1, email: 'a@a.com' });
  });

  it('login delegates to service and returns token', async () => {
    service.login.mockResolvedValue({ access_token: 't' });
    const res = await controller.login({ email: 'a@a.com', password: 'x' } as any);
    expect(service.login).toHaveBeenCalledWith('a@a.com', 'x');
    expect(res).toEqual({ access_token: 't' });
  });

  it('logout acknowledges and relies on client to discard token', () => {
    expect(controller.logout()).toEqual({ loggedOut: true });
  });

  it('me returns req.user when guard passes', () => {
    const req = { user: { userId: 1, email: 'a@a.com' } } as any;
    expect(controller.me(req)).toEqual(req.user);
  });
});
