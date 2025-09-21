import { UsersController } from '../src/users/users.controller';

describe('UsersController', () => {
  it('health returns ok true', () => {
    const controller = new UsersController();
    expect(controller.health()).toEqual({ ok: true });
  });
});
