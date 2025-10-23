import {Inject, Injectable, Logger, OnModuleDestroy} from '@nestjs/common';
import Redis from 'ioredis';
import {createClient, RedisClientType} from "redis";
import {DEFAULTS} from "../config";
import {RedisClient} from "ioredis/built/connectors/SentinelConnector/types";
import {RedisUsersOnlineRepository} from "./redis.redisUsersOnlineRepository";
import {ClientProxy} from "@nestjs/microservices";
import {firstValueFrom} from "rxjs";
import {use} from "passport";

interface MessagesInsideRedis {
    contacts: Record<number, number>;
    groups: Record<number, number>;

}

@Injectable()
export class RedisPendingNotificationsRepository implements OnModuleDestroy {
    private logger = new Logger(RedisPendingNotificationsRepository.name);

    private redis: Redis;

    constructor(
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
        private readonly redisUsersOnlineRepository: RedisUsersOnlineRepository,
    ) {
        this.redis = new Redis(DEFAULTS.REDIS_URL);
        this.redis.on('connect', () => this.logger.log('Redis connected'));
        this.redis.on('error', (err) => this.logger.error(`Redis error: ${err}`));
    }

    onModuleDestroy() {
        this.redis.quit();
    }

    private async scanKeys(pattern: string): Promise<string[]> {
        const keys: string[] = [];
        let cursor = '0';
        do {
            const [nextCursor, found] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
            cursor = nextCursor;
            keys.push(...found);
        } while (cursor !== '0');
        return keys;
    }

    /**
     * Communication using Redis Service:
     */

    private async obtainGroupName(groupId: number): Promise<string> {
        const result = await firstValueFrom(
            this.redisService.send({ cmd: 'groups:get_group_name' }, { groupId: groupId })
        );
        if (!result) { // Old group
            this.logger.warn(`[obtainGroupName] Failed to obtain group name for groupId: ${groupId}, result: ${JSON.stringify(result)}`);
            return 'Old Group';
        }
        return result;
    }

    private async obtainContactEmail(contactId: number, userId: number): Promise<string> {
        const result = await firstValueFrom(
            this.redisService.send({ cmd: 'contacts:get_contact_other_email' }, { contactId: contactId, userId: userId })
        );
        if (!result) { // Old contact
            this.logger.warn(`[obtainContactEmail] Failed to obtain contact email for contactId: ${contactId}, result: ${JSON.stringify(result)}`);
            return 'Old Contact';
        }
        return result;
    }

    /**
     * Key and Pattern Structure:
     */

    private readonly pendingNotificationsPrefix = 'pending_notifications';
    private readonly messageNotificationsSecondPrefix = 'message';
    private readonly contactNotificationsSecondPrefix = 'contact';
    private readonly groupNotificationsSecondPrefix = 'group';
    private readonly deletedContactSecondPrefix = 'deleted_contact';
    private readonly deletedGroupSecondPrefix = 'deleted_group';
    private readonly unreadDeletedThirdPrefix = 'unread'; // used for deleted contacts/groups that haven't been read (doubling the amount of deleted second prefixes)

    private getPendingNotificationsKeyStructure(
        secondPrefix: string,
        userId: number,
        contactId: number | null | undefined = null,
        groupId: number | null | undefined = null
    ): string {
        if (
            (contactId && groupId) ||
            (secondPrefix === this.messageNotificationsSecondPrefix && !contactId && !groupId) ||
            (secondPrefix !== this.messageNotificationsSecondPrefix && (contactId || groupId))
        ) {
            this.logger.error(`Error while creating key: secondPrefix = ${secondPrefix}, userId = ${userId}, contactId = ${contactId}, groupId = ${groupId}`);
            // TODO solve error situation
        }

        if (secondPrefix === this.messageNotificationsSecondPrefix) { // TODO check if it is better to have userId:chatId or chatId:userId
            return `${this.pendingNotificationsPrefix}:${secondPrefix}` +
                (contactId ? `_${this.contactNotificationsSecondPrefix}` : `_${this.groupNotificationsSecondPrefix}`)
                + `:${userId}:${contactId || groupId}`;
        }
        return `${this.pendingNotificationsPrefix}:${secondPrefix}:${userId}`;
    }

    private getMessagePendingNotificationsKey(userId: number, contactId: number | null | undefined, groupId: number | null | undefined): string {  // TODO adjust message format to handle both contactId and groupId
        if (groupId && contactId || (!groupId && !contactId)) {
            this.logger.error(`Error while creating message key: userId = ${userId}, contactId = ${contactId}, groupId = ${groupId}`);
        }
        return this.getPendingNotificationsKeyStructure(this.messageNotificationsSecondPrefix, userId, contactId, groupId);
    }

    private getMessageContactPendingNotificationsSubKey(userId: number, contactId: number): string {
        return this.getPendingNotificationsKeyStructure(this.messageNotificationsSecondPrefix, userId, contactId, null);
    }

    private getMessageGroupPendingNotificationsSubKey(userId: number, groupId: number): string {
        return this.getPendingNotificationsKeyStructure(this.messageNotificationsSecondPrefix, userId, null, groupId);
    }

    private getContactPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.contactNotificationsSecondPrefix, userId);
    }

    private getGroupPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.groupNotificationsSecondPrefix, userId);
    }

    private getDeletedContactPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.deletedContactSecondPrefix, userId);
    }

    private getDeletedContactUnreadPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.deletedContactSecondPrefix + `_${this.unreadDeletedThirdPrefix}`, userId);
    }

    private getDeletedGroupPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.deletedGroupSecondPrefix, userId);
    }

    private getDeletedGroupUnreadPendingNotificationsKey(userId: number): string {
        return this.getPendingNotificationsKeyStructure(this.deletedGroupSecondPrefix + `_${this.unreadDeletedThirdPrefix}`, userId);
    }

    private getAllMessagePendingNotificationsPattern(userId: number): string {
        return `${this.pendingNotificationsPrefix}:${this.messageNotificationsSecondPrefix}_*:${userId}:*`;
    }

    /**
     * Formating Notifications:
     */

    private async formatMessagePendingNotification(
        count: number,
        userId: number,
        contactId: number | null | undefined,
        groupId: number | null | undefined
    ): Promise<string> {

        if (groupId && contactId || (!groupId && !contactId)) {
            this.logger.error(`Error while formatting message notification: contactId = ${contactId}, groupId = ${groupId}`);
        }

        const contactEmail = contactId ? await this.obtainContactEmail(contactId, userId) : null;
        const groupName = groupId ? await this.obtainGroupName(groupId) : null;

        return `You have received ${count} new message${count > 1 ? 's' : ''} from ${contactEmail || groupName}`;
    }

    private async formatMessageContactPendingNotification(count: number, userId: number, contactId: number): Promise<string> {
        return await this.formatMessagePendingNotification(count, userId, contactId, null);
    }

    private async formatMessageGroupPendingNotification(count: number, userId: number, groupId: number): Promise<string> {
        return await this.formatMessagePendingNotification(count, userId, null, groupId);
    }

    private async formatContactPendingNotification(contactId: number, userId: number): Promise<string> {
        const contactEmail = await this.obtainContactEmail(contactId, userId);
        return `You have a new contact request from ${contactEmail}`;
    }

    private async formatGroupPendingNotification(groupId: number): Promise<string> {
        const groupName = await this.obtainGroupName(groupId);
        return `You have been added to the group ${groupName}`;
    }

    private formatDeletedContactPendingNotification(email: string, unread: boolean): string {
        return `Your contact ${email} has deleted their account${unread ? ' before you could see it.' : '.'}`;
    }

    private formatDeletedGroupPendingNotification(name: string, unread: boolean): string {
        return `The group ${name} has been deleted${unread ? ' before you could see it.' : '.'}`;
    }

    /**
     * Methods to Manage Message Pending Notifications:
     */

    private parseCounter(value: string | null): number {
        const parsed = parseInt(value ?? '0', 10);
        return isNaN(parsed) ? 0 : parsed;
        /*return value ? parseInt(value, 10) : 0;*/
    }

    // Increment the count of pending message notifications from a specific contact/group
    async incrementMessageNotification(userId: number, contactId: number | null | undefined, groupId: number | null | undefined): Promise<void> {
        this.logger.log(`[IncrementMessageNotification] userId = ${userId}, contactId = ${contactId}, groupId = ${groupId}`);
        if (await this.redisUsersOnlineRepository.isUserOnline(userId)) return;
        const key = this.getMessagePendingNotificationsKey(userId, contactId, groupId);
        await this.redis.incr(key);
    }

    // Get the count of pending messages from a specific contact/group
    async getMessageNotificationCount(userId: number, contactId: number | null | undefined, groupId: number | null | undefined): Promise<number> {
        const key = this.getMessagePendingNotificationsKey(userId, contactId, groupId);
        const count = await this.redis.get(key);
        return this.parseCounter(count);
    }

    // Check if there are pending message notifications from a specific contact/group
    async hasMessageNotification(userId: number, contactId?: number | null | undefined, groupId?: number | null | undefined): Promise<boolean> {
        if ((contactId && groupId) || (!contactId && !groupId)) {
            this.logger.error(`[HasMessageNotification] Invalid params: userId=${userId}, contactId=${contactId}, groupId=${groupId}`);
            return false;
        }
        const key = this.getMessagePendingNotificationsKey(userId, contactId, groupId);
        const exists = await this.redis.exists(key);
        return exists === 1;
    }

    async hasMessageContactNotification(userId: number, contactId: number): Promise<boolean> {
        return await this.hasMessageNotification(userId, contactId, null);
    }

    async hasMessageGroupNotification(userId: number, groupId: number): Promise<boolean> {
        return await this.hasMessageNotification(userId, null, groupId);
    }

    async hasAnyMessageNotification(userId: number): Promise<boolean> {
        const keys = await this.scanKeys(this.getAllMessagePendingNotificationsPattern(userId));
        return keys.length > 0;
    }

    // Get all pending message notifications, and optionally pop and format them
    private async getWithOptionalPopAndFormatAllMessageNotification(
        userId: number,
        pop: boolean = false,
        format: boolean = false
    ): Promise<MessagesInsideRedis | string[]> {
        const pattern = this.getAllMessagePendingNotificationsPattern(userId);
        const keys = await this.scanKeys(pattern);

        const contactsSet: Record<number, number> = {};
        const groupsSet: Record<number, number> = {};
        const formattedList: string[] = [];

        for (const key of keys) {
            const parts = key.split(':');
            const targetIdStr = parts[parts.length - 1];
            let value = pop ? await this.redis.getdel(key) : await this.redis.get(key);
            const count = this.parseCounter(value);

            if (key.includes(`_${this.contactNotificationsSecondPrefix}`)) {
                const contactId = parseInt(targetIdStr);
                !format ? contactsSet[contactId] = count : formattedList.push(await this.formatMessageContactPendingNotification(count, userId, contactId));
            } else if (key.includes(`_${this.groupNotificationsSecondPrefix}`)) {
                const groupId = parseInt(targetIdStr);
                !format ? groupsSet[groupId] = count : formattedList.push(await this.formatMessageGroupPendingNotification(count, userId, groupId));
            }
        }

        return !format ? {contacts: contactsSet, groups: groupsSet} : formattedList;
    }

    async getAllMessageNotifications(userId: number): Promise<MessagesInsideRedis> {
        return await this.getWithOptionalPopAndFormatAllMessageNotification(userId, false, false) as MessagesInsideRedis;
    }

    async popAllMessageNotifications(userId: number): Promise<MessagesInsideRedis> {
        return await this.getWithOptionalPopAndFormatAllMessageNotification(userId, true, false) as MessagesInsideRedis;
    }

    async getFormattedAllMessageNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatAllMessageNotification(userId, false, true) as string[];
    }

    async popFormattedAllMessageNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatAllMessageNotification(userId, true, true) as string[];
    }

    // Clear all message notifications for a user
    async clearAllMessageNotifications(userId: number): Promise<void> {
        const pattern = this.getAllMessagePendingNotificationsPattern(userId);
        const keys = await this.scanKeys(pattern);
        if (keys.length > 0) {
            await this.redis.del(...keys);
        }
    }

    private async clearMessageNotification(userId: number, contactId: number | null | undefined, groupId: number | null | undefined): Promise<string> {
        if (groupId && contactId || (!groupId && !contactId)) {
            this.logger.error(`Error while creating message key: userId = ${userId}, contactId = ${contactId}, groupId = ${groupId}`);
        }
        const key = this.getMessagePendingNotificationsKey(userId, contactId, groupId);
        await this.redis.del(key);
        return key;
    }

    async clearMessageContactNotification(userId: number, contactId: number): Promise<void> {
        await this.clearMessageNotification(userId, contactId, null);
    }

    async clearMessageGroupNotification(userId: number, groupId: number): Promise<void> {
        await this.clearMessageNotification(userId, null, groupId);
    }

    /**
     * Methods to Manage Contact Pending Notifications:
     */


    // Add a pending contact notification for a user
    async addContactNotification(userId: number, contactId: number): Promise<void> {
        this.logger.log(`[AddContactNotification] userId = ${userId}, contactId = ${contactId}`);
        if (await this.redisUsersOnlineRepository.isUserOnline(userId)) return;
        const key = this.getContactPendingNotificationsKey(userId);
        await this.redis.sadd(key, contactId.toString());
    }

    // Check if there is a pending contact notification for a user
    async hasContactNotification(userId: number, contactId: number): Promise<boolean> {
        const key = this.getContactPendingNotificationsKey(userId);
        return (await this.redis.sismember(key, contactId.toString())) === 1;
    }

    async hasAnyContactNotification(userId: number): Promise<boolean> {
        const count = await this.redis.scard(this.getContactPendingNotificationsKey(userId));
        return count > 0;
    }

    // Get all pending contact notifications for a user
    async getWithOptionalPopAndFormatContactNotifications(userId: number, pop: boolean = false, format: boolean = false): Promise<number[] | string[]> {
        const key = this.getContactPendingNotificationsKey(userId);
        const members = await this.redis.smembers(key);

        if (pop) {
            await this.redis.del(key);
        }

        if (!format) {
            return members.map(Number);
        }
        return await Promise.all(members.map(id => this.formatContactPendingNotification(Number(id), userId)));
    }

    async getContactNotifications(userId: number): Promise<number[]> {
        return await this.getWithOptionalPopAndFormatContactNotifications(userId, false, false) as number[];
    }

    async popContactNotifications(userId: number): Promise<number[]> {
        return await this.getWithOptionalPopAndFormatContactNotifications(userId, true, false) as number[];
    }

    async getFormattedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatContactNotifications(userId, false, true) as string[];
    }

    async popFormattedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatContactNotifications(userId, true, true) as string[];
    }

    // Clear all pending contact notifications for a user
    async clearContactNotifications(userId: number): Promise<void> {
        const key = this.getContactPendingNotificationsKey(userId);
        await this.redis.del(key);
    }

    async clearContactNotification(userId: number, contactId: number): Promise<void> {
        const key = this.getContactPendingNotificationsKey(userId);
        await this.redis.srem(key, contactId.toString());
    }

    /**
     * Methods to Manage Group Pending Notifications:
     */

    // Add a pending group notification for a user
    async addGroupNotification(userId: number, groupId: number): Promise<void> {
        this.logger.log(`[AddGroupNotification] userId = ${userId}, groupId = ${groupId}`);
        if (await this.redisUsersOnlineRepository.isUserOnline(userId)) return;
        const key = this.getGroupPendingNotificationsKey(userId);
        await this.redis.sadd(key, groupId.toString());
    }

    // Check if there is a pending group notification for a user
    async hasGroupNotification(userId: number, groupId: number): Promise<boolean> {
        const key = this.getGroupPendingNotificationsKey(userId);
        return (await this.redis.sismember(key, groupId.toString())) === 1;
    }

    async hasAnyGroupNotification(userId: number): Promise<boolean> {
        const count = await this.redis.scard(this.getGroupPendingNotificationsKey(userId));
        return count > 0;
    }

    // Get all pending group notifications for a user
    async getWithOptionalPopAndFormatGroupNotifications(userId: number, pop: boolean = false, format: boolean = false): Promise<number[] | string[]> {
        const key = this.getGroupPendingNotificationsKey(userId);
        const members = await this.redis.smembers(key);

        if (pop) {
            await this.redis.del(key);
        }

        if (!format) {
            return members.map(Number);
        }
        return Promise.all(members.map(id => this.formatGroupPendingNotification(Number(id))));
    }

    async getGroupNotifications(userId: number): Promise<number[]> {
        return await this.getWithOptionalPopAndFormatGroupNotifications(userId, false, false) as number[];
    }

    async popGroupNotifications(userId: number): Promise<number[]> {
        return await this.getWithOptionalPopAndFormatGroupNotifications(userId, true, false) as number[];
    }

    async getFormattedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatGroupNotifications(userId, false, true) as string[];
    }

    async popFormattedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatGroupNotifications(userId, true, true) as string[];
    }

    // Clear all pending group notifications for a user
    async clearGroupNotifications(userId: number): Promise<void> {
        const key = this.getGroupPendingNotificationsKey(userId);
        await this.redis.del(key);
    }

    async clearGroupNotification(userId: number, groupId: number): Promise<void> {
        const key = this.getGroupPendingNotificationsKey(userId);
        await this.redis.srem(key, groupId.toString());
    }

    /**
     * Methods to Manage Deleted Contact Pending Notifications:
     */

    async addDeletedContactNotification(userId: number, contactId: number, email: string | null | undefined): Promise<void> {
        let key: string;

        if (await this.hasContactNotification(userId, contactId)) {
            await this.clearContactNotification(userId, contactId);
            key = this.getDeletedContactUnreadPendingNotificationsKey(userId);
        }
        else {
            key = this.getDeletedContactPendingNotificationsKey(userId);
        }

        await this.clearMessageContactNotification(userId, contactId);

        // Checking if user is online after clearing message notifications to avoid errors
        if (!email || await this.redisUsersOnlineRepository.isUserOnline(userId)) return;

        // TODO consider storing messages
        await this.redis.sadd(key, email);
    }

    async hasDeletedContactNotification(userId: number, email: string): Promise<boolean> {
        const keyRead = this.getDeletedContactPendingNotificationsKey(userId);
        const keyUnread = this.getDeletedContactUnreadPendingNotificationsKey(userId);

        const [existsPending, existsUnread] = await Promise.all([
            this.redis.sismember(keyRead, email),
            this.redis.sismember(keyUnread, email),
        ]);

        return existsPending === 1 || existsUnread === 1;
    }

    async hasAnyDeletedContactNotification(userId: number): Promise<boolean> {
        const [pending, unread] = await Promise.all([
            this.redis.scard(this.getDeletedContactPendingNotificationsKey(userId)),
            this.redis.scard(this.getDeletedContactUnreadPendingNotificationsKey(userId)),
        ]);
        return (pending + unread) > 0;
    }

    // Get all deleted contact notifications for a user
    private async getWithOptionalPopAndFormatDeletedContactNotifications(userId: number, pop: boolean = false, format: boolean = false): Promise<string[]> {
        const keys = [
            this.getDeletedContactPendingNotificationsKey(userId),
            this.getDeletedContactUnreadPendingNotificationsKey(userId),
        ];
        const result: string[] = [];

        for (const key of keys) {
            const members = await this.redis.smembers(key);

            if (pop) {
                await this.redis.del(key);
            }

            if (!format) {
                result.push(...members);
            }
            else {
                const unread = key.includes(this.unreadDeletedThirdPrefix);
                result.push(
                    ...members.map(email => this.formatDeletedContactPendingNotification(email, unread))
                );
            }
        }

        return result;
    }

    async getDeletedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedContactNotifications(userId, false, false);
    }

    async popDeletedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedContactNotifications(userId, true, false);
    }

    async getFormattedDeletedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedContactNotifications(userId, false, true);
    }

    async popFormattedDeletedContactNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedContactNotifications(userId, true, true);
    }

    async clearAllDeletedContactNotifications(userId: number): Promise<void> {
        const keyPending = this.getDeletedContactPendingNotificationsKey(userId);
        const keyUnread = this.getDeletedContactUnreadPendingNotificationsKey(userId);

        await Promise.all([
            this.redis.del(keyPending),
            this.redis.del(keyUnread),
        ]);
    }

    /**
     * Methods to Manage Deleted Group Pending Notifications:
     */

    async addDeletedGroupNotification(userId: number, groupId: number, name: string | null | undefined): Promise<void> {
        let key: string;

        if (await this.hasGroupNotification(userId, groupId)) {
            await this.clearGroupNotification(userId, groupId);
            key = this.getDeletedGroupUnreadPendingNotificationsKey(userId);
        }
        else {
            key = this.getDeletedGroupPendingNotificationsKey(userId);
        }

        await this.clearMessageGroupNotification(userId, groupId);

        // Checking if user is online after clearing message notifications to avoid errors
        if (!name || await this.redisUsersOnlineRepository.isUserOnline(userId)) return;

        // TODO consider storing messages
        await this.redis.sadd(key, name);
    }

    async hasDeletedGroupNotification(userId: number, name: string): Promise<boolean> {
        const keyRead = this.getDeletedGroupPendingNotificationsKey(userId);
        const keyUnread = this.getDeletedGroupUnreadPendingNotificationsKey(userId);

        const [existsPending, existsUnread] = await Promise.all([
            this.redis.sismember(keyRead, name),
            this.redis.sismember(keyUnread, name),
        ]);

        return existsPending === 1 || existsUnread === 1;
    }

    async hasAnyDeletedGroupNotification(userId: number): Promise<boolean> {
        const [pending, unread] = await Promise.all([
            this.redis.scard(this.getDeletedGroupPendingNotificationsKey(userId)),
            this.redis.scard(this.getDeletedGroupUnreadPendingNotificationsKey(userId)),
        ]);
        return (pending + unread) > 0;
    }

    // Get all pending group notifications for a user
    private async getWithOptionalPopAndFormatDeletedGroupNotifications(userId: number, pop: boolean = false, format: boolean = false): Promise<string[]> {
        const keys = [
            this.getDeletedGroupPendingNotificationsKey(userId),
            this.getDeletedGroupUnreadPendingNotificationsKey(userId),
        ];
        const result: string[] = [];

        for (const key of keys) {
            const members = await this.redis.smembers(key);

            if (pop) {
                await this.redis.del(key);
            }

            if (!format) {
                result.push(...members);
            }
            else {
                const unread = key.includes(this.unreadDeletedThirdPrefix);
                result.push(
                    ...members.map(name => this.formatDeletedGroupPendingNotification(name, unread))
                );
            }
        }

        return result;
    }

    async getDeletedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedGroupNotifications(userId, false, false);
    }

    async popDeletedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedGroupNotifications(userId, true, false);
    }

    async getFormattedDeletedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedGroupNotifications(userId, false, true);
    }

    async popFormattedDeletedGroupNotifications(userId: number): Promise<string[]> {
        return await this.getWithOptionalPopAndFormatDeletedGroupNotifications(userId, true, true);
    }

    async clearAllDeletedGroupNotifications(userId: number): Promise<void> {
        const keyPending = this.getDeletedGroupPendingNotificationsKey(userId);
        const keyUnread = this.getDeletedGroupUnreadPendingNotificationsKey(userId);

        await Promise.all([
            this.redis.del(keyPending),
            this.redis.del(keyUnread),
        ]);
    }

    /**
     * Methods to Manage All Pending Notifications At Once:
     * (IMPORTANT: deletedGroup is commented because it is not used at the moment)
     */


    async hasAnyNotification(userId: number): Promise<boolean> {
        const [
            msg,
            contact,
            group,
            deletedContact,
            //deletedGroup
        ] = await Promise.all([
            this.hasAnyMessageNotification(userId),
            this.hasAnyContactNotification(userId),
            this.hasAnyGroupNotification(userId),
            this.hasAnyDeletedContactNotification(userId),
            //this.hasAnyDeletedGroupNotification(userId),
        ]);

        return (
            msg
            || contact
            || group
            || deletedContact
            //|| deletedGroup
        );
    }


    private async getFormattedWithOptionalPopAllNotifications(userId: number, pop: boolean = false): Promise<string[]> {
        const notifications: string[] = [];
        notifications.push(...await this.getWithOptionalPopAndFormatAllMessageNotification(userId, pop, true) as string[]);
        notifications.push(...await this.getWithOptionalPopAndFormatContactNotifications(userId, pop, true) as string[]);
        notifications.push(...await this.getWithOptionalPopAndFormatGroupNotifications(userId, pop, true) as string[]);
        notifications.push(...await this.getWithOptionalPopAndFormatDeletedContactNotifications(userId, pop, true) as string[]);
        //notifications.push(...await this.getWithOptionalPopAndFormatDeletedGroupNotifications(userId, pop, true) as string[]);
        return notifications;
    }

    async getFormattedAllNotifications(userId: number): Promise<string[]> {
        this.logger.log(`[GetAllNotifications] userId = ${userId}`);
        return await this.getFormattedWithOptionalPopAllNotifications(userId, false);
    }

    async popFormattedAllNotifications(userId: number): Promise<string[]> {
        this.logger.log(`[PopAll] userId = ${userId}`);
        return await this.getFormattedWithOptionalPopAllNotifications(userId, true);
    }

    /*
    async clearAllNotifications(userId: number): Promise<void> {
        this.logger.log(`[ClearAll] userId = ${userId}`);
        await this.clearAllMessageNotifications(userId);
        await this.clearContactNotifications(userId);
        await this.clearGroupNotifications(userId);
        await this.clearAllDeletedContactNotifications(userId);
        //await this.clearAllDeletedGroupNotifications(userId);
    }
    */

    async clearAllNotifications(userId: number): Promise<void> {
        this.logger.log(`[ClearAll] userId = ${userId}`);
        await Promise.all([
            this.clearAllMessageNotifications(userId),
            this.clearContactNotifications(userId),
            this.clearGroupNotifications(userId),
            this.clearAllDeletedContactNotifications(userId),
            //this.clearAllDeletedGroupNotifications(userId),
        ]);
    }


}