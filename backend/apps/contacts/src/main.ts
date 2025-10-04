import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ContactsModule } from './contacts.module';
import { CONFIG } from '@common/config'; // import your centralized config

async function bootstrap() {
    const app = await NestFactory.createMicroservice(ContactsModule, {
        transport: Transport.TCP,
        options: { host: '0.0.0.0', port: CONFIG.CONTACTS_PORT },
    });

    await app.listen();
    Logger.log(
        `Contacts microservice listening on TCP ${CONFIG.CONTACTS_PORT}`,
        'Bootstrap'
    );
}

bootstrap();
