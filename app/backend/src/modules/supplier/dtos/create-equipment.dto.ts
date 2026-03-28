import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateEquipmentDto {
  @IsString()
  name!: string;

  @IsString()
  categoryId!: string;

  @IsString()
  technicalDescription!: string;

  @IsNumber()
  @Min(0)
  dailyPrice!: number;

  @IsBoolean()
  requiresOperator!: boolean;

  @IsString()
  region!: string;

  @IsIn(['ACTIVE', 'INACTIVE'])
  @IsOptional()
  status?: 'ACTIVE' | 'INACTIVE';
}
