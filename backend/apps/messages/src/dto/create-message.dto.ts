import {IsInt, IsOptional, IsString, MinLength, Validate} from 'class-validator';
import {ContactOrGroupValidator} from "./contact-or-group-validator";

export class CreateMessageDto {
    @IsInt()
    userId!: number;

    @IsOptional()
    @IsInt()
    contactId?: number;

    @IsOptional()
    @IsInt()
    groupId?: number;

    @IsString()
    @MinLength(1)
    content!: string;

    @Validate(ContactOrGroupValidator)
    _check?: any;
}
