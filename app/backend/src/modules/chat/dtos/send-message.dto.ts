import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsIn(['TEXT', 'IMAGE', 'DOCUMENT'])
  type!: 'TEXT' | 'IMAGE' | 'DOCUMENT';

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  contentText?: string;
}
