import { Socket } from 'socket.io';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {CONFIG} from "@common/config";

@Injectable()
export class WsJwtGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) {}

    canActivate(context: ExecutionContext): boolean {
        const client: Socket = context.switchToWs().getClient<Socket>();
        const token = client.handshake.auth?.token;

        if (!token) {
            throw new UnauthorizedException('[WsJwtGuard] No token provided');
        }

        try {
            const payload = this.jwtService.verify(token, { secret: CONFIG.JWT_SECRET }); // TODO someone verify this, jwt doesn't have associated secrte with module, idk why pls HELP AAAAAAA
            (client as any).user = payload; // attach user info like HTTP request
            return true;
        } catch (err) {
            throw new UnauthorizedException('[WsJwtGuard] Invalid token');
        }
    }
}