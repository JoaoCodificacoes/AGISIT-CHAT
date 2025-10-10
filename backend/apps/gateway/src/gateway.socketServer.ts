import {Logger, OnModuleInit, UnauthorizedException, UseGuards} from '@nestjs/common';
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
import {createClient, RedisClientType} from "redis";
import {RedisUsersOnlineRepository} from "./gateway.redisUsersOnlineRepository";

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

    constructor(
        private readonly jwtService: JwtService,
        private readonly usersOnlineRepository: RedisUsersOnlineRepository,
    ) {}


    async handleConnection(client: Socket) { // TODO verify if async gives problems, if so remove await
        // Logic of WsJwtGuard here, because handleConnection doesn't support @UseGuards here

        const token = client.handshake.auth?.token;
        if (!token) {
            client.disconnect();
            throw new UnauthorizedException('[WebSocket] No token provided');
        }
        try {
            const payload = this.jwtService.verify(token, { secret: CONFIG.JWT_SECRET }); // TODO someone verify this, jwt doesn't have associated secrte with module, idk why pls HELP AAAAAAA
            const userId = payload.sub;
            await this.usersOnlineRepository.setUserOnline(userId, client.id);
            console.log(`[WebSocket] Connected User ID: ${userId}; Socket ID: ${client.id}`);

            // TODO needs to update users list in contacts

        } catch (err) {
            client.disconnect();
            throw new UnauthorizedException('[WebSocket] Invalid token');
        }
    }

    async handleDisconnect(client: Socket) {
        const userId = await this.usersOnlineRepository.getUserIdFromSocket(client);
        if (userId) {
            console.log(`[WebSocket] Disconnect User ID: ${userId}`);
            await this.usersOnlineRepository.deleteUserOnline(userId);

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

    async emitNewMessageToUser(toUserId: number, message: any) {
        // Emit tag must be the same as in chat page from frontend
        await this.emitToUser(toUserId, 'messages:new', message);
    }

    async emitOnlineUsers() {
        this.emitToAll('usersOnline', await this.usersOnlineRepository.getAllOnlineUserIds());
    }

    async emitOnlineUsersToUser(toUserId: number) {
        await this.emitToUser(toUserId, 'usersOnline', await this.usersOnlineRepository.getAllOnlineUserIds());
    }

    async emitNewContactToUser(toUserId: number, contact: any) {
        // Emit tag must be the same as in protected page from frontend
        await this.emitToUser(toUserId, 'contacts:new', contact);
    }

    async emitNewGroupToUser(toUserId: number, group: { groupId: number; groupName: string }) {
        // Emit tag must match what your frontend is listening to
        await this.emitToUser(toUserId, 'groups:new', group);
    }


    private async emitToUser(toUserId: number, tag: string, data: any) {
        if (await this.usersOnlineRepository.hasUserOnline(toUserId)) {
            this.logger.log(`Emitting to user ${toUserId} with tag ${tag} and data ${JSON.stringify(data)}`);
            const clientId = await this.usersOnlineRepository.getUserOnlineSocketId(toUserId)
            if (clientId) {
                this.server.to(clientId).emit(tag, data);
            }
        }
    }

    private emitToAll(tag: string, data: any) {
        this.server.emit(tag, data);
    }

}
