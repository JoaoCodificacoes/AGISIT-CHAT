import {Injectable, OnModuleInit, Logger, Inject} from '@nestjs/common';
import {createClient, RedisClientType} from 'redis';
import { SocketServer } from './gateway.socketServer';
import {ClientProxy} from "@nestjs/microservices";
import {firstValueFrom} from "rxjs";

@Injectable()
export class RedisBridge implements OnModuleInit {
    private readonly logger = new Logger(RedisBridge.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private readonly socketServer: SocketServer,
        @Inject('CONTACTS_SERVICE') private readonly contactsClient: ClientProxy,
    ) {}

    async onModuleInit() {
        this.redisClient = createClient({ url: process.env.REDIS_URL || "http://localhost:6379" }); // TODO check if url format is correct
        this.redisClient.on("error", (err) =>
            this.logger.error("[REDIS] Error: ", err));
        await this.redisClient.connect();

        // This channel is used to notify the frontend users about new messages
        await this.redisClient.subscribe("messages:new", async (messageJson) => {
            const data = JSON.parse(messageJson);
            this.logger.log("[REDIS] Subscriber received new message: ", data);

            // Verify the specific user receiver from the associated contact
            this.logger.log("[REDIS] contactId: ", data.contactId); // TODO remove this
            this.logger.log("typeof messageJson:", typeof messageJson);
            this.logger.log("typeof data:", typeof data);
            const contact = await this.getContactFromId(data.contactId);

            const receiverUserId = contact.userAId === data.senderId ? contact.userBId : contact.userAId;
            this.socketServer.emitNewMessageToUser(receiverUserId, data);

        });

        // This channel is used to notify the frontend users about new messages
        await this.redisClient.subscribe("contacts:new", (contactJson) => {
            const data = JSON.parse(contactJson);
            this.logger.log("[REDIS] Subscriber received new contact: ", data);

            // TODO send message to specific users wit websocket
        });
    }

    private getContactFromId(contactId: number) {
        console.log("[REDIS] AAAAAAAAAAAAAAAAAAAAAAAAAAA Getting contact from ID: ", contactId); // TODO remove
        return firstValueFrom(
            this.contactsClient.send({cmd: 'find_by_id'}, {id: contactId}),
        );
    }

}
