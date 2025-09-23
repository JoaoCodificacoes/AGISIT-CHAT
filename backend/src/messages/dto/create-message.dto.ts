import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateMessageDto {
  @IsInt()
  contactId!: number;

  @IsString()
  @IsNotEmpty()
  content!: string;
}
