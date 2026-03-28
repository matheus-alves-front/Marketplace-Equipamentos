import { Module } from '@nestjs/common';
import { ChatController } from './controllers/chat.controller';
import { ChatService } from './services/chat.service';
import { SupplierModule } from '../supplier/supplier.module';

@Module({
  imports: [SupplierModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
