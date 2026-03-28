import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { AppConfigService } from '../../../common/configs/app-config.service';
import { StorageService } from '../../supplier/services/storage.service';
import { ListMessagesQueryDto } from '../dtos/list-messages-query.dto';
import { SendMessageDto } from '../dtos/send-message.dto';

function looksLikeContact(text: string) {
  const normalized = text.toLowerCase();
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(normalized);
  const hasPhone = /\b(\+?\d{1,3}\s?)?(\(?\d{2,3}\)?\s?)?\d{4,5}[-\s]?\d{4}\b/.test(
    normalized,
  );
  return hasEmail || hasPhone;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly storage: StorageService,
  ) {}

  private async assertParticipantAndPaid(user: CurrentUser, rentalId: string) {
    const rental = await this.prisma.rental.findUnique({
      where: { id: rentalId },
      include: { payment: true },
    });
    if (!rental) throw new NotFoundException('Aluguel não encontrado.');

    const isClient = rental.clientAccountId === user.accountId;
    const isSupplier = rental.supplierCompanyId === user.supplierCompanyId;
    if (!isClient && !isSupplier)
      throw new NotFoundException('Chat não encontrado.');

    if (!rental.payment || rental.payment.status !== 'PAID') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Chat disponível apenas após pagamento confirmado.',
      });
    }

    return rental;
  }

  async getThreadByRental(user: CurrentUser, rentalId: string) {
    const rental = await this.assertParticipantAndPaid(user, rentalId);
    const thread = await this.prisma.chatThread.findUnique({
      where: { rentalId: rental.id },
    });
    if (!thread) throw new NotFoundException('Thread não encontrada.');
    return { thread };
  }

  async listMessages(user: CurrentUser, threadId: string, query: ListMessagesQueryDto) {
    const thread = await this.prisma.chatThread.findUnique({
      where: { id: threadId },
      include: { rental: { include: { payment: true } } },
    });
    if (!thread) throw new NotFoundException('Thread não encontrada.');

    await this.assertParticipantAndPaid(user, thread.rentalId);

    const limit = Math.min(Math.max(query.limit ?? 30, 1), 50);
    const messages = await this.prisma.chatMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(query.cursor
        ? {
            skip: 1,
            cursor: { id: query.cursor },
          }
        : {}),
    });

    const nextCursor = messages.length === limit ? messages[messages.length - 1].id : null;
    return { messages, nextCursor };
  }

  async sendMessage(
    user: CurrentUser,
    threadId: string,
    dto: SendMessageDto,
    file?: Express.Multer.File,
  ) {
    const thread = await this.prisma.chatThread.findUnique({
      where: { id: threadId },
      include: { rental: { include: { payment: true } } },
    });
    if (!thread) throw new NotFoundException('Thread não encontrada.');

    const rental = await this.assertParticipantAndPaid(user, thread.rentalId);

    if (thread.status === 'ARCHIVED' || rental.status === 'FINISHED') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Chat arquivado. Mensagens em modo somente leitura.',
      });
    }

    const senderType =
      rental.clientAccountId === user.accountId ? 'CLIENT' : 'SUPPLIER';

    let mediaUrl: string | null = null;
    let storageKey: string | null = null;

    if (dto.type === 'TEXT') {
      const content = dto.contentText?.trim();
      if (!content) throw new BadRequestException('Mensagem vazia.');
      if (this.config.chatBlockContacts && looksLikeContact(content)) {
        throw new BadRequestException({
          error: 'BAD_REQUEST',
          message: 'Não compartilhe contatos fora da plataforma.',
        });
      }
      const message = await this.prisma.chatMessage.create({
        data: {
          threadId,
          senderType,
          senderAccountId: user.accountId,
          type: 'TEXT',
          contentText: content,
        },
      });
      return { message };
    }

    if (!file || (!((file as any).buffer) && !((file as any).path)))
      throw new BadRequestException('Envie um arquivo.');
    const saved = this.storage.saveMulterFile(file);
    storageKey = saved.storageKey;
    mediaUrl = saved.urlPath;

    const message = await this.prisma.chatMessage.create({
      data: {
        threadId,
        senderType,
        senderAccountId: user.accountId,
        type: dto.type,
        mediaUrl,
        storageKey,
        mediaMimeType: file.mimetype,
        mediaSizeBytes: file.size,
      },
    });
    return { message };
  }
}
