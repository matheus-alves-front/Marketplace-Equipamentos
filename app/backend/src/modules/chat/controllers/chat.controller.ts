import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { ChatService } from '../services/chat.service';
import { ListMessagesQueryDto } from '../dtos/list-messages-query.dto';
import { SendMessageDto } from '../dtos/send-message.dto';

@UseGuards(JwtAuthGuard)
@Controller('/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('/threads/:rentalId')
  threadByRental(@CurrentUserDecorator() user: CurrentUser, @Param('rentalId') rentalId: string) {
    return this.chatService.getThreadByRental(user, rentalId);
  }

  @Get('/threads/:threadId/messages')
  listMessages(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('threadId') threadId: string,
    @Query() query: ListMessagesQueryDto,
  ) {
    return this.chatService.listMessages(user, threadId, query);
  }

  @UseInterceptors(FileInterceptor('file'))
  @Post('/threads/:threadId/messages')
  send(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('threadId') threadId: string,
    @Body() dto: SendMessageDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.chatService.sendMessage(user, threadId, dto, file);
  }
}

