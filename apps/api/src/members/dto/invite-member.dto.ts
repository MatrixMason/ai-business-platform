import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class InviteMemberDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  roleCode: string;
}
