import {IsEmail} from "class-validator";

export class UserDto {
    id!: number;
    @IsEmail()
    email!: string;
    password!: string;
}