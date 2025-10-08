import {Injectable, Logger, OnModuleInit} from '@nestjs/common';
import Redis from 'ioredis';
import {createClient, RedisClientType} from "redis";
import {CONFIG} from "./config";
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

    getOnlineUsersKey(): string {
        return this.onlineUsersKey;
    }

    async hasUserOnline(userId: number): Promise<boolean> {
        return await this.redis.hexists(this.onlineUsersKey, userId.toString()) === 1;
    }

    async deleteUserOnline(userId: number): Promise<void> {
        await this.redis.hdel(this.onlineUsersKey, userId.toString());
    }

    async getUserOnlineSocketId(userId: number): Promise<string | null> {
        return /* await */ this.redis.hget(this.onlineUsersKey, userId.toString());
    }

    async setUserOnline(userId: number, socketId: string): Promise<void> {
        if (await this.hasUserOnline(userId)) return;
        await this.redis.hset(this.onlineUsersKey, userId.toString(), socketId);
    }

    async getAllOnlineUserIds(): Promise<number[]> {
        const keys = await this.redis.hkeys(this.onlineUsersKey);
        return keys.map((id) => Number(id));
    }

    async getUserIdFromSocket(client: Socket): Promise<number | null> {
        const allUsers = await this.redis.hgetall(this.onlineUsersKey);
        const entry = Object.entries(allUsers).find(([_, socketId]) => socketId === client.id);
        return entry ? Number(entry[0]) : null;
    }
}
