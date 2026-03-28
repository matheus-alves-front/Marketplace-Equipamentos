import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsIn(['PF', 'PJ'])
  personType!: 'PF' | 'PJ';

  @IsString()
  cpfCnpj!: string;

  @IsString()
  legalName!: string;

  @IsOptional()
  @IsString()
  tradeName?: string;

  @IsEmail()
  email!: string;

  @MinLength(8)
  password!: string;

  @MinLength(8)
  passwordConfirmation!: string;
}
