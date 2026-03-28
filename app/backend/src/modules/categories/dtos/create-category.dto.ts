import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @MinLength(2)
  @IsString()
  name!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

