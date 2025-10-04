import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { PrismaService } from './prisma/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'CONTACTS_SERVICE',
        transport: Transport.TCP,
        options: { host: 'localhost', port: 4002, retryAttempts: 5, retryDelay: 3000 },
      },
    ]),
  ],
  providers: [MessagesService, PrismaService],
  controllers: [MessagesController],
})
export class MessagesModule {}
