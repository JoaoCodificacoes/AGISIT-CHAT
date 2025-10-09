import {Injectable, Logger, OnModuleInit} from '@nestjs/common';
import Redis from 'ioredis';
import {createClient, RedisClientType} from "redis";
import {CONFIG} from "../config";
import {Socket} from "socket.io";

@Injectable()
export class RedisUsersOnlineRepository {
    private logger = new Logger(RedisUsersOnlineRepository.name);

    private readonly onlineUsersKey = 'online_users';

    private redis: Redis;

    constructor() {
        this.redis = new Redis(CONFIG.REDIS_URL);
        this.redis.on('connect', () => this.logger.log('Redis connected'));
        this.redis.on('error', (err) => this.logger.error('Redis error', err));
    }

    private getUserKeyExpression(userId: number) {
        return `${this.onlineUsersKey}:${userId}`;
    }

    private getAllUsersKeyExpression() {
        return `${this.onlineUsersKey}:*`;
    }

    async getUserSocketCount(userId: number): Promise<number> {
        return /* await */ this.redis.scard(this.getUserKeyExpression(userId));
    }

    async getAllUserSockets(userId: number): Promise<string[]> {
        return /* await */ this.redis.smembers(this.getUserKeyExpression(userId));
    }

    async getAllOnlineUserIds(): Promise<number[]> {
        // Get all keys matching the pattern '<key>:*'
        const keys = await this.redis.keys(this.getAllUsersKeyExpression());

        // Extract user IDs from the keys
        return keys.map(key => Number(key.split(':')[1]));
    }

    async getUserIdFromSocket(socketId: string): Promise<number | null> {
        const keys = await this.redis.keys(this.getAllUsersKeyExpression());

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
        await this.redis.sadd(this.getUserKeyExpression(userId), socketId);
    }

    async deleteAllUserSockets(userId: number): Promise<void> {
        await this.redis.del(this.getUserKeyExpression(userId));
    }

    async removeUserSocket(userId: number, socketId: string): Promise<void> {
        await this.redis.srem(this.getUserKeyExpression(userId), socketId);
    }

    async isUserOnline(userId: number): Promise<boolean> {
        const count = await this.getUserSocketCount(userId);
        return count > 0;
    }
}
