import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRentalRequestDto {
  @IsString()
  equipmentId!: string;

  @IsDateString()
  startDateTime!: string;

  @IsDateString()
  endDateTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

