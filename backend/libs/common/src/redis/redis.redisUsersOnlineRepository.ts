import {Injectable, Logger, OnModuleDestroy} from '@nestjs/common';
import Redis from 'ioredis';
import {createClient, RedisClientType} from "redis";
import {DEFAULTS} from "../config"
import {Socket} from "socket.io";

@Injectable()
export class RedisUsersOnlineRepository implements OnModuleDestroy {
    private logger = new Logger(RedisUsersOnlineRepository.name);

    private redis: Redis;

    constructor() {
        this.redis = new Redis(DEFAULTS.REDIS_URL);
        this.redis.on('connect', () => this.logger.log('Redis connected'));
        this.redis.on('error', (err) => this.logger.error('Redis error', err));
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
     * Users Online and Sockets related:
     */

    private readonly onlineUsersPrefix = 'online_users';

    private getUserKey(userId: number) {
        return `${this.onlineUsersPrefix}:${userId}`;
    }

    private getAllUsersPattern() {
        return `${this.onlineUsersPrefix}:*`;
    }

    async getUserSocketCount(userId: number): Promise<number> {
        return /* await */ this.redis.scard(this.getUserKey(userId));
    }

    async getAllUserSockets(userId: number): Promise<string[]> {
        return /* await */ this.redis.smembers(this.getUserKey(userId));
    }

    async getAllOnlineUserIds(): Promise<number[]> {
        // Get all keys matching the pattern '<key>:*'
        const keys = await this.scanKeys(this.getAllUsersPattern());

        // Extract user IDs from the keys
        return keys.map(key => Number(key.split(':')[1]));
    }

    async getUserIdFromSocket(socketId: string): Promise<number | null> {
        const keys = await this.scanKeys(this.getAllUsersPattern());

        for (const key of keys) {
            const sockets = await this.redis.smembers(key); // All socket IDs for this user
            if (sockets.includes(socketId)) {
                // Extracts userId from '<key>:{userId}'
                return Number(key.split(':')[1]);
            }
        }

        return null;
    }


    async addUserSocket(userId: number, socketId: string): Promise<void> {
        await this.redis.sadd(this.getUserKey(userId), socketId);
    }

    async deleteAllUserSockets(userId: number): Promise<void> {
        await this.redis.del(this.getUserKey(userId));
    }

    async removeUserSocket(userId: number, socketId: string): Promise<void> {
        await this.redis.srem(this.getUserKey(userId), socketId);
    }

    async isUserOnline(userId: number): Promise<boolean> {
        const count = await this.getUserSocketCount(userId);
        return count > 0;
    }

    async isUserOffline(userId: number): Promise<boolean> {
        const count = await this.getUserSocketCount(userId);
        return count <= 0;
    }

    async clearAll(): Promise<void> {
        const keys = await this.scanKeys(this.getAllUsersPattern());
        if (keys.length > 0) {
            await this.redis.del(...keys);
        }
    }

}
