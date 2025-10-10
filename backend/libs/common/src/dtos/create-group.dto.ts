import { IsString, IsNotEmpty, IsArray, ArrayNotEmpty, IsNumber } from 'class-validator';

export class CreateGroupDto {
    @IsNumber()
    creatorId!: number;

    @IsString()
    @IsNotEmpty()
    name!: string;

    @IsArray()
    @ArrayNotEmpty()
    @IsNumber({}, { each: true })
    memberIds!: number[];
}
