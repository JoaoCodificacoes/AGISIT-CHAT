import {Controller, Get, Req, UseGuards} from '@nestjs/common';
import {AuthGuard} from "@nestjs/passport";
import {Request} from 'express';

interface AuthUser {
    userId: string;
    email: string;
    createdAt: string;
}

@Controller('users')
export class UsersController {
    @Get('health')
    health() {
        return {ok: true};
    }

    @UseGuards(AuthGuard('jwt'))
    @Get('me')
    getMe(@Req() req: Request) {
        const user = req.user as AuthUser | undefined;
        console.log(user); // TODO remove
        if (!user) return null;
        return { userId: user.userId, email: user.email};
    }
}
