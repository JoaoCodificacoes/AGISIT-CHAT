import { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions, Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import {RedisConnectionsKeeper} from "./RedisConnectionsKeeper";

export class RedisIOAdapter extends IoAdapter {
    private adapterConstructor: ReturnType<typeof createAdapter>;

    constructor(
        app: INestApplicationContext,
        private readonly connectionsKeeper: RedisConnectionsKeeper,
    ) {
        super(app);

        const pubClient = this.connectionsKeeper.createClient();
        const subClient = this.connectionsKeeper.createClient(); // Duplicate for sub (Socket.io requirement)

        this.adapterConstructor = createAdapter(pubClient, subClient);
    }

    createIOServer(port: number, options?: ServerOptions): Server {
        const server = super.createIOServer(port, options) as Server;
        server.adapter(this.adapterConstructor);
        return server;
    }
}