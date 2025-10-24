import {Logger, OnModuleDestroy, OnModuleInit, UseGuards} from '@nestjs/common';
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
import {CONFIG} from "../config";
import {RedisUsersOnlineRepository} from '@common/redis/redis.redisUsersOnlineRepository';
import {RedisPendingNotificationsRepository} from '@common/redis/redis.redisPendingNotificationsRepository';
import {createClient} from "redis";
import { createAdapter } from "@socket.io/redis-adapter";

@WebSocketGateway({
    namespace: '/api', // Default namespace
    cors: {
        //origin: 'http://localhost:3000', // TODO I don't think it is useful the specify a url
        credentials: true,
    },
})
export class SocketServer implements OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy, OnModuleInit {
    @WebSocketServer()
    server!: Server; // This will be initialized by the framework

    private readonly logger = new Logger(SocketServer.name);

    constructor(
        private readonly jwtService: JwtService,
        private readonly usersOnlineRepository: RedisUsersOnlineRepository,
        private readonly pendingNotificationsRepository: RedisPendingNotificationsRepository,
    ) {}

    async onModuleInit() {
        const pubClient = createClient({ url: CONFIG.REDIS_URL });
        const subClient = pubClient.duplicate();

        await Promise.all([pubClient.connect(), subClient.connect()]);

        this.server.adapter(createAdapter(pubClient, subClient));
    }

    onModuleDestroy() {
        this.usersOnlineRepository.clearAll();
    }

    async handleConnection(client: Socket) {
        // Logic of WsJwtGuard here, because handleConnection doesn't support @UseGuards here

        const token = client.handshake.auth?.token;
        if (!token) {
            client.disconnect();
            //TODO this would crash sv kinda crazy , maybe use emit if u wanna notify user
            //throw new UnauthorizedException('[WebSocket] No token provided');
        }
        try {
            const payload = this.jwtService.verify(token, { secret: CONFIG.JWT_SECRET }); // TODO someone verify this, jwt doesn't have associated secrte with module, idk why pls HELP AAAAAAA
            const userId = payload.sub;
            await this.usersOnlineRepository.addUserSocket(userId, client.id);
            this.logger.log(`[CONNECTION] User ID: ${userId}; Socket ID: ${client.id}; Total Sockets: ${await this.usersOnlineRepository.getUserSocketCount(userId)}`);

            await this.emitPendingNotificationsToUser(userId); // TODO consider removing this to only handleExample with 'notifications:ask' event

            // TODO needs to update users list in contacts, careful with amount of sockets

        } catch (err) {
            client.disconnect();
            //TODO this would crash sv kinda crazy , maybe use emit if u wanna notify user
            //throw new UnauthorizedException('[WebSocket] Invalid token');
        }
    }

    async handleDisconnect(client: Socket) {
        const userId = await this.usersOnlineRepository.getUserIdFromSocket(client.id);
        if (userId) {
            await this.usersOnlineRepository.removeUserSocket(userId, client.id);
            this.logger.log(`[DISCONNECTION] User ID: ${userId}, Socket ID: ${client.id}; Remaining Sockets: ${await this.usersOnlineRepository.getUserSocketCount(userId)}`);

            // TODO needs to update users list in contacts, careful with amount of sockets
        }
        else {
            this.logger.log(`[DISCONNECTION]: User ID: ?????, Socket ID: ${client.id}`);
        }
    }


    @UseGuards(WsJwtGuard)
    @SubscribeMessage('notifications:read')
    async handleReadNotifications(
        @ConnectedSocket() client: Socket,
    ) {
        const userId = (client as any).user.sub;

        this.logger.log(`[HandleReadNotifications] userID: ${userId}`);

        await this.pendingNotificationsRepository.clearAllNotifications(userId);
    }

    @UseGuards(WsJwtGuard)
    @SubscribeMessage('notifications:ask')
    async handleAskNotifications(
        @ConnectedSocket() client: Socket,
    ) {
        const userId = (client as any).user.sub;

        this.logger.log(`[HandleAskNotifications] userID: ${userId}`);

        await this.emitPendingNotificationsToUser(userId);
    }

    async emitPendingNotificationsToUser(toUserId: number) {
        const notifications = await this.pendingNotificationsRepository.getFormattedAllNotifications(toUserId);
        // Emit tag must be the same as in TODO complete from frontend
        //if (notifications.length <= 0) return;
        await this.emitToUser(toUserId, 'notifications:pending', notifications);
    }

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
        const sockets = await this.usersOnlineRepository.getAllUserSockets(toUserId);

        if (sockets.length !== 0) {
            this.logger.log(`[EMITTING_TO] UserID: ${toUserId}, Tag ${tag}, Data ${JSON.stringify(data)}`);

            sockets.forEach((socketId) => {
                this.server.to(socketId).emit(tag, data);
            });
        }
    }

    private emitToAll(tag: string, data: any) {
        this.logger.log(`[EMITTING_TO_ALL] Tag ${tag}, Data ${JSON.stringify(data)}`);
        this.server.emit(tag, data);
    }

    async emitContactRemovedToUser(userId: number, contactId: number) {
        await this.emitToUser(userId, 'contacts:removed', contactId);
    }

}
