import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import {DEFAULTS} from "../config";

@Injectable()
export class RedisConnectionsKeeper implements OnModuleDestroy {
    private clients: Redis[] = [];

    async onModuleDestroy(): Promise<void> {
        for (const client of this.clients) {
            await client.quit();
        }
    }

    createClient(): Redis {
        const client = new Redis(DEFAULTS.REDIS_URL);

        client.on('error', (err) => {
            console.error(`Redis client error: ${err.message}`);
        });

        this.clients.push(client);
        return client;
    }
}