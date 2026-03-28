import { Module } from '@nestjs/common';
import { CheckoutController } from './controllers/checkout.controller';
import { PaymentsController } from './controllers/payments.controller';
import { PaymentsService } from './services/payments.service';

@Module({
  controllers: [CheckoutController, PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}

