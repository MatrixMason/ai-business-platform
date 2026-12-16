import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateMemberRoleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  roleCode: string;
}
