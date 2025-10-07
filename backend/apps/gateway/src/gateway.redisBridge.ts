import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import {createClient, RedisClientType} from 'redis';
import { SocketServer } from './gateway.socketServer';

@Injectable()
export class RedisBridge implements OnModuleInit {
    private readonly logger = new Logger(RedisBridge.name);
    private redisClient: RedisClientType | undefined;

    constructor(private readonly socketServer: SocketServer) {}

    async onModuleInit() {
        this.redisClient = createClient({ url: process.env.REDIS_URL || "http://localhost:6379" }); // TODO check if url format is correct
        this.redisClient.on("error", (err) =>
            this.logger.error("[REDIS] Error: ", err));
        await this.redisClient.connect();

        await this.redisClient.subscribe("messages:new", (message) => {
            this.logger.log("[REDIS] Subscriber received new message: ", message);

            const data = JSON.parse(message);

            this.logger.log("[REDIS] data: ", data);

            // TODO send message to specific users
            //this.socketServer.emitNewMessageToUser(data);
        });

        await this.redisClient.subscribe("contacts:new", (contact) => {
            this.logger.log("[REDIS] Subscriber received new contact: ", contact);

            const data = JSON.parse(contact);

            // TODO send message to specific users
            //this.socketServer.emitNewMessage(data);
        });
    }
}
