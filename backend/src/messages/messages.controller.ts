import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { AuthGuard } from '@nestjs/passport';
import { CreateMessageDto } from './dto/create-message.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('messages')
export class MessagesController {
  constructor(private messages: MessagesService) {}

  @Post()
  create(@Body() dto: CreateMessageDto, @Req() req: any) {
    const userId = req.user.userId as number;
    return this.messages.create(userId, dto.contactId, dto.content);
  }

  @Get(':contactId')
  list(@Param('contactId') contactId: string, @Req() req: any) {
    const userId = req.user.userId as number;
    return this.messages.list(userId, Number(contactId));
  }
}
