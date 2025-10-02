import {UsersController} from '../src/users/users.controller';

describe('UsersController', () => {
    it('health returns ok true', () => {
        const controller = new UsersController();
        expect(controller.health()).toEqual({ok: true});
    });

    it('getMe returns null if no user', () => {
        const controller = new UsersController();
        const req = {user: undefined} as any;
        expect(controller.getMe(req)).toBeNull();
    });

    it('getMe returns user data if user is present', () => {
        const controller = new UsersController();
        const req = {user: {id: '1', email: 'test@example.com', createdAt: '2024-01-01'}} as any;
        expect(controller.getMe(req)).toEqual({id: '1', email: 'test@example.com', createdAt: '2024-01-01'});
    });
});
