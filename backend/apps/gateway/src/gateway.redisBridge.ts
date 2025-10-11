import {Injectable, OnModuleInit, Logger, Inject} from '@nestjs/common';
import {createClient, RedisClientType} from 'redis';
import {SocketServer} from './gateway.socketServer';
import {ClientProxy} from "@nestjs/microservices";
import {firstValueFrom} from "rxjs";
import {CONFIG} from "./config";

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

        // This channel is used to notify the frontend users about new messages
        await this.redisClient.subscribe("messages:new", async (messageJson) => {
            const data = JSON.parse(messageJson);
            this.logger.log(`[REDIS] Subscriber received new message: ${JSON.stringify(data)}`);

            if (data.contactId) {
                const contact = await this.getContactFromId(data.contactId);
                this.logger.debug(`[REDIS] Subscriber associated contact to message ${data.id} : ${JSON.stringify(contact)}`)
                const receiverUserId = contact.userAId === data.senderId ? contact.userBId : contact.userAId;

                await this.socketServer.emitNewMessageToUser(data.senderId, data);
                await this.socketServer.emitNewMessageToUser(receiverUserId, data);
            }

            if (data.groupId) {
                const members = await firstValueFrom(
                    this.redisService.send({cmd: 'groups:get_membership_list'}, {groupId: data.groupId})
                );

                members.forEach((member: { userId: number }) => {
                    this.socketServer.emitNewMessageToUser(member.userId, data);
                });
            }
        });


        // This channel is used to notify the frontend users about new contacts
        await this.redisClient.subscribe("contacts:new", (multipleContactJson) => {
            const data = JSON.parse(multipleContactJson);
            this.logger.log(`[REDIS] Subscriber received new contact: ${JSON.stringify(data)}`);
            this.socketServer.emitNewContactToUser(data.senderUserId, data.newContactForSender);
            this.socketServer.emitNewContactToUser(data.targetUserId, data.newContactForTarget);
        });

        await this.redisClient.subscribe("groups:new", (groupJson) => {
            const data = JSON.parse(groupJson);
            this.logger.log(`[REDIS] Subscriber received new group: ${JSON.stringify(data)}`);

            const {groupId, groupName, memberIds} = data;

            memberIds.forEach((userId: number) => {
                this.socketServer.emitNewGroupToUser(userId, {
                    groupId,
                    groupName
                });
            });
        });

    }

    private getContactFromId(contactId: number) {
        return firstValueFrom(
            this.redisService.send({cmd: 'contacts:find_contact_by_id'}, {id: contactId}),
        );
    }

}
