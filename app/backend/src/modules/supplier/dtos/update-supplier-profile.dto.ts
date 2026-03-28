import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSupplierProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  companyName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  serviceRegion?: string;

  @IsOptional()
  @IsArray()
  eventTypes?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  operationalRules?: string;
}

