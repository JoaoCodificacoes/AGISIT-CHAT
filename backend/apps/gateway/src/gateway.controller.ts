import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards, OnModuleInit, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { firstValueFrom } from 'rxjs';
import { CreateContactDto } from '@common/dtos/create-contact.dto';

@Controller()
export class GatewayController implements OnModuleInit {
    private readonly logger = new Logger(GatewayController.name);

    constructor(
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
        @Inject('CONTACTS_SERVICE') private readonly contactsClient: ClientProxy,
        @Inject('MESSAGES_SERVICE') private readonly messagesClient: ClientProxy,
    ) {}

    async onModuleInit() {
        this.logger.log('Connecting to microservices...');
        await this.authClient.connect()
            .then(() => console.log('Auth client connected'))
            .catch(err => console.error('Auth client failed to connect', err));
        await this.contactsClient.connect();
        await this.messagesClient.connect();
        this.logger.log('Microservices connected!');
    }


    @UseGuards(AuthGuard('jwt'))
    @Get('auth/me')
    me(@Req() req: any) {
        this.logger.log(`GET /auth/me called for userId=${req.user.userId}`);
        return { email: req.user.email, userId: req.user.sub || req.user.userId };
    }

    @Post('auth/login')
    async login(@Body() body: any) {
        this.logger.log(`POST /auth/login called with body=${JSON.stringify(body)}`);
        const result = await firstValueFrom(this.authClient.send({ cmd: 'auth_login' }, body));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @Post('auth/register')
    async register(@Body() body: any) {
        this.logger.log(`POST /auth/register called with body=${JSON.stringify(body)}`);
        const result = await firstValueFrom(this.authClient.send({ cmd: 'auth_register' }, body));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('auth/logout')
    logout(@Req() req: any) {
        this.logger.log(`POST /auth/logout called for userId=${req.user.userId}`);
        return { loggedOut: true };
    }

    // Contacts
    @UseGuards(AuthGuard('jwt'))
    @Get('contacts')
    async listContacts(@Req() req: any) {
        this.logger.log(`GET /contacts called for userId=${req.user.userId}`);
        const result = await firstValueFrom(this.contactsClient.send({ cmd: 'list_contacts' }, { userId: req.user.userId }));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('contacts')
    async addContact(@Req() req: any, @Body() body: CreateContactDto) {
        this.logger.log(`POST /contacts called for userId=${req.user.userId} with body=${JSON.stringify(body)}`);
        const result = await firstValueFrom(this.contactsClient.send({ cmd: 'add_contact' }, { userId: req.user.userId, ...body }));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Delete('contacts/:id')
    async removeContact(@Req() req: any, @Param('id') id: string) {
        this.logger.log(`DELETE /contacts/${id} called for userId=${req.user.userId}`);
        const result = await firstValueFrom(this.contactsClient.send({ cmd: 'remove_contact' }, { userId: req.user.userId, id: Number(id) }));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    // Messages
    @UseGuards(AuthGuard('jwt'))
    @Get('messages/:contactId')
    async listMessages(@Req() req: any, @Param('contactId') contactId: string) {
        this.logger.log(`GET /messages/${contactId} called for userId=${req.user.userId}`);
        const result = await firstValueFrom(this.messagesClient.send({ cmd: 'list_messages' }, { userId: req.user.userId, contactId: Number(contactId) }));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('messages')
    async sendMessage(@Req() req: any, @Body() body: { contactId: number; content: string }) {
        this.logger.log(`POST /messages called for userId=${req.user.userId} with body=${JSON.stringify(body)}`);
        const result = await firstValueFrom(this.messagesClient.send({ cmd: 'send_message' }, { userId: req.user.userId, ...body }));
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Get('users/me')
    async getMe(@Req() req: any) {
        this.logger.log(`GET /users/me called for userId=${req.user.userId}`);
        const payload = { userId: req.user.userId, email: req.user.email };
        this.logger.log(`Sending payload to authClient: ${JSON.stringify(payload)}`);
        const user = await firstValueFrom(this.authClient.send({ cmd: 'users_me' }, payload));
        this.logger.log(`Response: ${JSON.stringify(user)}`);
        return user;
    }


}

