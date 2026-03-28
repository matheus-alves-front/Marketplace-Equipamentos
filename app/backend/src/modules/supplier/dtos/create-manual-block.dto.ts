import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateManualBlockDto {
  @IsDateString()
  startDateTime!: string;

  @IsDateString()
  endDateTime!: string;

  @IsOptional()
  @IsString()
  note?: string;
}
