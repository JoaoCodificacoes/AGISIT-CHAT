import {Logger, UnauthorizedException, UseGuards} from '@nestjs/common';
import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    MessageBody,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { WsJwtGuard } from './WsJwtGuard';
import { JwtService } from '@nestjs/jwt';
import {CONFIG} from "./config";

@WebSocketGateway({
    namespace: '/api', // Default namespace
    cors: {
        //origin: 'http://localhost:3000', // TODO I don't think it is useful the specify a url
        credentials: true,
    },
})
export class SocketServer implements OnGatewayConnection, OnGatewayDisconnect { // TODO maybe get better name for this class and file
    @WebSocketServer()
    server!: Server; // This will be initialized by the framework

    private readonly logger = new Logger(SocketServer.name);
    private onlineUsers: Map<number, string> = new Map();

    constructor(private readonly jwtService: JwtService) {}


    handleConnection(client: Socket) {
        // Logic of WsJwtGuard here, because handleConnection doesn't support @UseGuards here

        const token = client.handshake.auth?.token;
        if (!token) {
            client.disconnect();
            throw new UnauthorizedException('[WebSocket] No token provided');
        }
        try {
            const payload = this.jwtService.verify(token, { secret: CONFIG.JWT_SECRET }); // TODO someone verify this, jwt doesn't have associated secrte with module, idk why pls HELP AAAAAAA
            const userId = payload.sub;
            if (!this.onlineUsers.has(userId)) {
                this.onlineUsers.set(userId, client.id);
            }
            console.log(`[WebSocket] Connected User ID: ${userId}; Socket ID: ${client.id}`);

            // TODO needs to update users list in contacts

        } catch (err) {
            client.disconnect();
            throw new UnauthorizedException('[WebSocket] Invalid token');
        }
    }

    handleDisconnect(client: Socket) {
        const userId = this.getUserIdFromSocket(client);
        if (userId) {
            console.log(`[WebSocket] Disconnect User ID: ${userId}`);
            this.onlineUsers.delete(userId)

            // TODO needs to update users list in contacts
        }
        else {
            console.log(`[WARNING]: Socket ${client.id} disconnected, but user not found`);
        }
    }

    /*
    @UseGuards(WsJwtGuard)
    @SubscribeMessage('userLogin') // Received tag must be the same as in protected page from frontend
    handleExample(
        @ConnectedSocket() client: Socket,
    ) {
        const userId = (client as any).user.sub;

        // ...

    }
    */

    private emitToUser(toUserId: number, tag: string, data: any) {
        if (this.onlineUsers.has(toUserId)) {
            this.logger.log(`Emitting to user ${toUserId} with tag ${tag} and data ${JSON.stringify(data)}`);
            const clientId = this.onlineUsers.get(toUserId)
            if (clientId) {
                this.server.to(clientId).emit(tag, data);
            }
        }
    }

    private emitToAll(tag: string, data: any) {
        this.server.emit(tag, data);
    }


    emitNewMessageToUser(toUserId: number, message: any) {
        // Emit tag must be the same as in chat page from frontend
        this.emitToUser(toUserId, 'messages:new', message);
    }

    emitOnlineUsers() {
        this.emitToAll('usersOnline', Array.from(this.onlineUsers.keys()));
    }

    emitOnlineUsersToUser(toUserId: number) {
        this.emitToUser(toUserId, 'usersOnline', Array.from(this.onlineUsers.keys()));
    }

    private getUserIdFromSocket(client: Socket): number | undefined | null {
        return Array.from(this.onlineUsers.entries())
            .find(([_, socketId]) => socketId === client.id)?.[0];
    }

    emitNewContactToUser(toUserId: number, contact: any) {
        // Emit tag must be the same as in protected page from frontend
        this.emitToUser(toUserId, 'contacts:new', contact);
    }
}
