import {Injectable, OnModuleInit, Logger, Inject} from '@nestjs/common';
import {createClient, RedisClientType} from 'redis';
import {ClientProxy} from "@nestjs/microservices";
import {firstValueFrom} from "rxjs";
import {SocketServer} from "../websocket/gateway.socketServer";
import {CONFIG} from "../config";

@Injectable()
export class RedisBridge implements OnModuleInit {
    private readonly logger = new Logger(RedisBridge.name);
    private redisClient: RedisClientType | undefined;

    constructor(
        private readonly socketServer: SocketServer,
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
    ) {
    }

    async onModuleInit() {
        this.redisClient = createClient({url: CONFIG.REDIS_URL});
        this.redisClient.on("error", (err) =>
            this.logger.error("[REDIS] Error: ", err));
        await this.redisClient.connect();

        await this.redisClient.subscribe("messages:new", async (messageJson) => {
            try {

                const rawMessage = JSON.parse(messageJson);
                this.logger.log(`[REDIS] Received new message: ${JSON.stringify(rawMessage)}`);

                const enrichedMessage = await this.enrichMessage(rawMessage);
                if (!enrichedMessage) {
                    this.logger.warn(`Failed to enrich message ${rawMessage.id}, sender not found.`);
                    return;
                }

                if (enrichedMessage.contactId) {
                    await this.handleDirectMessage(enrichedMessage);
                }

                if (enrichedMessage.groupId) {
                    await this.handleGroupMessage(enrichedMessage);
                }
            }
            catch (error) {
                    if (error instanceof Error) {
                        this.logger.error(
                            `[REDIS] Failed to process message: ${error.message}`,
                            error.stack
                        );
                    } else {
                        this.logger.error(
                            `[REDIS] An unknown error occurred while processing message: ${JSON.stringify(error)}`
                        );
                    }
                }
        });

        this.logger.log("[REDIS] Subscribed to 'messages:new' channel.");




        // This channel is used to notify the frontend users about new contacts
        await this.redisClient.subscribe("contacts:new", (multipleContactJson) => {
            const data = JSON.parse(multipleContactJson);
            this.logger.log(`[REDIS] Subscriber received new contact: ${JSON.stringify(data)}`);
            this.socketServer.emitNewContactToUser(data.senderUserId, data.newContactForSender);
            this.socketServer.emitNewContactToUser(data.targetUserId, data.newContactForTarget);
        });


        await this.redisClient.subscribe("groups:new", (groupJson) => {
            const newGroup = JSON.parse(groupJson);
            this.logger.log(`[REDIS] Subscriber received new group: ${JSON.stringify(newGroup)}`);

            const memberIds = newGroup.members.map((member: { userId: number }) => member.userId);

            memberIds.forEach((userId: number) => {
                this.socketServer.emitNewGroupToUser(userId, newGroup);
            });
        });

        await this.redisClient.subscribe("contacts:remove", (removeJson) => {
            const data = JSON.parse(removeJson);
            this.logger.log(`[REDIS] Subscriber received contact removal: ${JSON.stringify(data)}`);

            this.socketServer.emitContactRemovedToUser(data.userId1, data.contactId);
            this.socketServer.emitContactRemovedToUser(data.userId2, data.contactId);
        });

    }

    private getContactFromId(contactId: number) {
        return firstValueFrom(
            this.redisService.send({cmd: 'contacts:find_contact_by_id'}, {id: contactId}),
        );
    }

    private async enrichMessage(rawMessage: any) {
        const user$ = this.redisService.send(
            { cmd: 'users:find_user_by_id' },
            { id: rawMessage.senderId }
        );
        const sender = await firstValueFrom(user$);

        if (!sender) return null;

        return {
            ...rawMessage,
            sender: {email: sender.email },
        };
    }

    private async handleDirectMessage(enrichedMessage: any) {
        const contact = await this.getContactFromId(enrichedMessage.contactId);

        if (!contact) {
            this.logger.warn(`Contact ID ${enrichedMessage.contactId} not found for message delivery.`);
            return;
        }

        const receiverUserId = contact.userAId === enrichedMessage.senderId ? contact.userBId : contact.userAId;

        await this.socketServer.emitNewMessageToUser(enrichedMessage.senderId, enrichedMessage);
        await this.socketServer.emitNewMessageToUser(receiverUserId, enrichedMessage);
    }

    private async handleGroupMessage(enrichedMessage: any) {
        const members = await firstValueFrom(
            this.redisService.send<{ userId: number }[]>(
                { cmd: 'groups:get_membership_list' },
                { groupId: enrichedMessage.groupId }
            )
        );

        if (!members || members.length === 0) return;

        const emitPromises = members.map(member =>
            this.socketServer.emitNewMessageToUser(member.userId, enrichedMessage)
        );

        await Promise.all(emitPromises);
    }

}
