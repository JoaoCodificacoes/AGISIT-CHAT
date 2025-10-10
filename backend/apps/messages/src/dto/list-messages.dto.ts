import {IsInt, IsOptional, Validate} from 'class-validator';
import {ContactOrGroupValidator} from "./contact-or-group-validator";

export class ListMessagesDto {
    @IsInt()
    userId!: number;

    @IsOptional()
    @IsInt()
    contactId?: number;

    @IsOptional()
    @IsInt()
    groupId?: number;

    @Validate(ContactOrGroupValidator)
    _check?: any;
}
