import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma-contacts/client';
import { CONFIG } from '@common/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    constructor() {
        // Make sure DATABASE_URL is set before PrismaClient reads it
        process.env.DATABASE_URL_CONTACTS = CONFIG.CONTACTS_DB_URL;
        super(); // now PrismaClient will use the correct URL
    }

    async onModuleInit() {
        await this.$connect();
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }
}
