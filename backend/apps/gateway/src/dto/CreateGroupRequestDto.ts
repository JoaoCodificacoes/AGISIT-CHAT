import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateGroupRequestDto {
    @IsString()
    @IsNotEmpty()
    name!: string;

    @IsArray()
    @IsNumber({}, { each: true })
    contactIds!: number[];
}