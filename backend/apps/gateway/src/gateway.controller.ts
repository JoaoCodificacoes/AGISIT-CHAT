import {
    Controller,
    Get,
    Post,
    Delete,
    Param,
    Body,
    Req,
    UseGuards,
    OnModuleInit,
    Logger,
    Inject,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import {ClientProxy} from '@nestjs/microservices';
import {AuthGuard} from '@nestjs/passport';
import {firstValueFrom} from 'rxjs';
import {catchError} from 'rxjs/operators';
import {CreateContactDto} from '@common/dtos/create-contact.dto';
import {CreateGroupDto} from "@common/dtos/create-group.dto";
import {CreateGroupRequestDto} from "./dto/CreateGroupRequestDto";

interface MicroserviceError {
    message: string;
    statusCode?: number;
}

@Controller()
export class GatewayController implements OnModuleInit {
    private readonly logger = new Logger(GatewayController.name);

    constructor(
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
    ) {
    }

    async onModuleInit() {
        this.logger.log('Connecting to microservices...');

        await this.redisService.connect()
            .then(() => this.logger.log('Redis client connected successfully.'))
            .catch(err => this.logger.error('Redis client failed to connect!', err));
        this.logger.log('Microservices connected!');
    }

    // ----------------------------------------------------------------------
    // Private Helper Method for Error Translation
    // ----------------------------------------------------------------------
    private handleMicroserviceError<T>() {
        return catchError((err: MicroserviceError) => {
            this.logger.error(`Microservice Error: ${JSON.stringify(err)}`);


            const status = err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;


            throw new HttpException(
                err.message || 'Internal Server Error',
                status
            );
        });
    }

    // ----------------------------------------------------------------------
    // AUTH ROUTES
    // ----------------------------------------------------------------------

    @UseGuards(AuthGuard('jwt'))
    @Get('auth/me')
    me(@Req() req: any) {
        this.logger.log(`GET /auth/me called for userId=${req.user.userId}`);
        return {email: req.user.email, userId: req.user.sub || req.user.userId};
    }

    @Post('auth/login')
    async login(@Body() body: any) {
        this.logger.log(`POST /auth/login called with body=${JSON.stringify(body)}`);

        const result$ = this.redisService.send({cmd: 'auth:login'}, body)
            .pipe(this.handleMicroserviceError());
        const result = await firstValueFrom(result$);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @Post('auth/register')
    async register(@Body() body: any) {
        this.logger.log(`POST /auth/register called with body=${JSON.stringify(body)}`);

        const result$ = this.redisService.send({cmd: 'auth:register'}, body)
            .pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('auth/logout')
    logout(@Req() req: any) {
        this.logger.log(`POST /auth/logout called for userId=${req.user.userId}`);

        return {loggedOut: true};
    }

    // ----------------------------------------------------------------------
    // CONTACTS ROUTES
    // ----------------------------------------------------------------------

    @UseGuards(AuthGuard('jwt'))
    @Get('contacts')
    async listContacts(@Req() req: any) {
        this.logger.log(`GET /contacts called for userId=${req.user.userId}`);

        const result$ = this.redisService.send({cmd: 'contacts:list_contacts'}, {userId: req.user.userId})
            .pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('contacts')
    async addContact(@Req() req: any, @Body() body: CreateContactDto) {
        this.logger.log(`POST /contacts called for userId=${req.user.userId} with body=${JSON.stringify(body)}`);

        const result$ = this.redisService.send({cmd: 'contacts:add_contact'}, {userId: req.user.userId, ...body})
            .pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Delete('contacts/:id')
    async removeContact(@Req() req: any, @Param('id') id: string) {
        this.logger.log(`DELETE /contacts/${id} called for userId=${req.user.userId}`);

        const result$ = this.redisService.send({cmd: 'contacts:remove_contact'}, {
            userId: req.user.userId,
            id: Number(id)
        })
            .pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response: ${JSON.stringify(result)}`);
        return result;
    }

    // ----------------------------------------------------------------------
    // MESSAGES ROUTES
    // ----------------------------------------------------------------------
    @UseGuards(AuthGuard('jwt'))
    @Get('messages/:chatType/:chatId')
    async listMessages(
        @Req() req: any,
        @Param('chatType') chatType: string,
        @Param('chatId') chatId: string,
    ) {
        this.logger.log(`GET /messages/${chatType}/${chatId} for userId=${req.user.userId}`);


        const isGroup = chatType.toLowerCase() === 'group';


        const payload = {
            userId: req.user.userId,
            contactId: !isGroup ? Number(chatId) : undefined,
            groupId: isGroup ? Number(chatId) : undefined,
        };


        const messages$ = this.redisService.send<{ senderId: number }[]>(
            { cmd: 'messages:list_messages' },
            payload
        ).pipe(this.handleMicroserviceError());

        const messages = await firstValueFrom(messages$);

        if (!Array.isArray(messages) || messages.length === 0) {
            return [];
        }


        const senderIds = [...new Set(messages.map(msg => msg.senderId))];


        const users$ = this.redisService.send<{ id: number; email: string }[]>(
            { cmd: 'users:find_many_by_ids' },
            { ids: senderIds }
        );
        const users = await firstValueFrom(users$);


        const userMap = new Map(users.map(user => [user.id, user]));
        const enrichedMessages = messages.map(message => ({
            ...message,
            sender: userMap.get(message.senderId) || null
        }));

        return enrichedMessages;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('messages')
    async sendMessage(@Req() req: any, @Body() body: { content: string; contactId?: number; groupId?: number }) {
        this.logger.log(`POST /messages for userId=${req.user.userId} with body=${JSON.stringify(body)}`);


        const payload = {
            userId: req.user.userId,
            content: body.content,
            contactId: body.contactId,
            groupId: body.groupId,
        };

        const result$ = this.redisService.send(
            { cmd: 'messages:send_message' },
            payload
        ).pipe(this.handleMicroserviceError());

        return await firstValueFrom(result$);
    }

    // ----------------------------------------------------------------------
    // USERS ROUTES
    // ----------------------------------------------------------------------

    @UseGuards(AuthGuard('jwt'))
    @Get('users/me')
    async getMe(@Req() req: any) {
        this.logger.log(`GET /users/me called for userId=${req.user.userId}`);
        const payload = {userId: req.user.userId, email: req.user.email};
        this.logger.log(`Sending payload to redisService: ${JSON.stringify(payload)}`);

        const user$ = this.redisService.send({cmd: 'auth:me'}, payload)
            .pipe(this.handleMicroserviceError());

        const user = await firstValueFrom(user$);
        this.logger.log(`Response: ${JSON.stringify(user)}`);
        return user;
    }


    // ----------------------------------------------------------------------
    // Groups ROUTES
    // ----------------------------------------------------------------------

    @UseGuards(AuthGuard('jwt'))
    @Get('groups')
    async listGroups(@Req() req: any) {
        this.logger.log(`GET /groups called for userId=${req.user.userId}`);
        const result$ = this.redisService.send(
            {cmd: 'groups:list_groups'},
            {userId: req.user.userId}
        ).pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        return result;
    }


    @UseGuards(AuthGuard('jwt'))
    @Post('groups')
    async createGroup(@Req() req: any, @Body() body: CreateGroupRequestDto) {
        this.logger.log(`POST /groups called by userId=${req.user.userId} with contactIds: [${body.contactIds?.join(', ')}]`);

        this.logger.log('Resolving contact IDs with the Contacts service...');
        const resolveIds$ = this.redisService.send<number[]>(
            {cmd: 'contacts:resolve_user_ids'},
            {
                requestingUserId: req.user.userId,
                contactIds: body.contactIds
            }
        ).pipe(this.handleMicroserviceError());

        const memberUserIds = await firstValueFrom(resolveIds$);

        const safeMemberUserIds = Array.isArray(memberUserIds) ? memberUserIds : [];

        if (!Array.isArray(memberUserIds)) {
            this.logger.warn(`Response from 'contacts:resolve_user_ids' was not an array. Proceeding with an empty list.`);
        } else {
            this.logger.log(`Resolved to user IDs: [${safeMemberUserIds.join(', ')}]`);
        }

        const allMemberIds = Array.from(new Set([req.user.userId, ...safeMemberUserIds]));


        const groupPayload: CreateGroupDto = {
            creatorId: req.user.userId,
            name: body.name,
            memberIds: allMemberIds,
        };

        this.logger.log(`Calling 'groups:create_group' with payload: ${JSON.stringify(groupPayload)}`);


        const result$ = this.redisService.send(
            {cmd: 'groups:create_group'},
            groupPayload
        ).pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response from 'groups:create_group': ${JSON.stringify(result)}`);
        return result;
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('groups/:id/leave')
    async leaveGroup(@Req() req: any, @Param('id') id: string) {
        this.logger.log(`POST /groups/${id}/leave called by userId=${req.user.userId}`);

        const result$ = this.redisService.send(
            {cmd: 'groups:leave_group'},
            {groupId: Number(id), userId: req.user.userId}
        ).pipe(this.handleMicroserviceError());

        const result = await firstValueFrom(result$);
        this.logger.log(`Response from 'groups:leave_group': ${JSON.stringify(result)}`);
        return result;
    }

}