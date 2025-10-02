import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { firstValueFrom } from 'rxjs';
import {CreateContactDto} from "@common/dtos/create-contact.dto";

@Controller()
export class GatewayController {
    constructor(
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
        @Inject('CONTACTS_SERVICE') private readonly contactsClient: ClientProxy,
        @Inject('MESSAGES_SERVICE') private readonly messagesClient: ClientProxy,
    ) {}

    // Auth endpoints
    @UseGuards(AuthGuard('jwt'))
    @Get('auth/me')
    me(@Req() req: any) {
        return { email: req.user.email, userId: req.user.sub || req.user.userId };
    }

    @Post('auth/login')
    async login(@Body() body: any) {
        return firstValueFrom(this.authClient.send({ cmd: 'login' }, body));
    }

    @Post('auth/register')
    async register(@Body() body: any) {
        return firstValueFrom(this.authClient.send({ cmd: 'register' }, body));
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('auth/logout')
    logout(@Req() req: any) {
        return { loggedOut: true };
    }

    // Contacts
    @UseGuards(AuthGuard('jwt'))
    @Get('contacts')
    async listContacts(@Req() req: any) {
        return firstValueFrom(this.contactsClient.send({ cmd: 'list' }, { userId: req.user.userId }));
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('contacts')
    async addContact(@Req() req: any, @Body() body: CreateContactDto) {
        return firstValueFrom(this.contactsClient.send({ cmd: 'add' }, { userId: req.user.userId, ...body }));
    }

    @UseGuards(AuthGuard('jwt'))
    @Delete('contacts/:id')
    async removeContact(@Req() req: any, @Param('id') id: string) {
        return firstValueFrom(this.contactsClient.send({ cmd: 'remove' }, { userId: req.user.userId, id: Number(id) }));
    }

    // Messages
    @UseGuards(AuthGuard('jwt'))
    @Get('messages/:contactId')
    async listMessages(@Req() req: any, @Param('contactId') contactId: string) {
        return firstValueFrom(this.messagesClient.send({ cmd: 'list' }, { userId: req.user.userId, contactId: Number(contactId) }));
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('messages')
    async sendMessage(@Req() req: any, @Body() body: { contactId: number; content: string }) {
        return firstValueFrom(this.messagesClient.send({ cmd: 'send' }, { userId: req.user.userId, ...body }));
    }

    @UseGuards(AuthGuard('jwt'))
    @Get('users/me')
    async getMe(@Req() req: any) {
        const user = await firstValueFrom(
            this.authClient.send({ cmd: 'me' }, { userId: req.user.userId, email: req.user.email, createdAt: req.user.createdAt })
        );
        return user; // returns { id, email, createdAt } for frontend
    }

}