import { IsIn, IsString } from 'class-validator';

export class InitiatePaymentDto {
  @IsString()
  rentalId!: string;

  @IsIn(['CARD', 'PIX'])
  method!: 'CARD' | 'PIX';
}
