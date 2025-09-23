import {Body, Controller, Delete, Get, Param, Post, Req, UseGuards} from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('contacts')
export class ContactsController {
  constructor(private contacts: ContactsService) {}

  @Get()
  list(@Req() req: any) {
    const userId = req.user.userId as number;
    return this.contacts.list(userId);
    
  }

  @Post()
  add(@Body() dto: CreateContactDto, @Req() req: any) {
    const userId = req.user.userId as number;
    return this.contacts.add(userId, dto.email);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
      const userId = req.user.userId as number;
      return this.contacts.remove(userId, Number(id));
  }


}
