import { Injectable, NotFoundException } from '@nestjs/common';
import type { ChatRequest } from '@nudge/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExtractionPipelineService, type RecentMessage } from '../ai/extraction-pipeline.service.js';
import { TaskExecutorService } from '../ai/task-executor.service.js';
import { toInputJson } from '../tasks/task-activity.service.js';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly extraction: ExtractionPipelineService,
    private readonly executor: TaskExecutorService,
  ) {}

  async getOrCreateDefaultConversation(userId: string) {
    const existing = await this.prisma.chatConversation.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' } });
    if (existing) return existing;
    return this.prisma.chatConversation.create({ data: { userId, title: 'Nudge' } });
  }

  async listMessages(userId: string, conversationId: string, cursor?: string, limit = 50) {
    const conversation = await this.prisma.chatConversation.findFirst({ where: { id: conversationId, userId } });
    if (!conversation) throw new NotFoundException('Conversation not found');

    return this.prisma.chatMessage.findMany({
      where: { conversationId, isDeleted: false },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
  }

  async sendMessage(userId: string, dto: ChatRequest) {
    const conversation = dto.conversationId
      ? await this.prisma.chatConversation.findFirst({ where: { id: dto.conversationId, userId } })
      : await this.getOrCreateDefaultConversation(userId);
    if (!conversation) throw new NotFoundException('Conversation not found');

    const existingUserMessage = await this.prisma.chatMessage.findUnique({ where: { clientMessageId: dto.clientMessageId } });
    if (existingUserMessage) {
      const assistantMessages = await this.prisma.chatMessage.findMany({
        where: { replyToMessageId: existingUserMessage.id },
        orderBy: { createdAt: 'asc' },
      });
      return { userMessage: existingUserMessage, assistantMessages };
    }

    const quoted = dto.quotedMessageId
      ? await this.prisma.chatMessage.findFirst({ where: { id: dto.quotedMessageId, conversationId: conversation.id } })
      : null;

    const userMessage = await this.prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        userId,
        role: 'USER',
        type: 'TEXT',
        content: dto.message,
        clientMessageId: dto.clientMessageId,
        quotedMessageId: quoted?.id,
        quotedContent: quoted?.content,
      },
    });

    const history = await this.prisma.chatMessage.findMany({
      where: { conversationId: conversation.id, isDeleted: false, id: { not: userMessage.id } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const recentMessages: RecentMessage[] = history.reverse().map((m) => ({ role: m.role as 'USER' | 'ASSISTANT', content: m.content }));

    const extraction = await this.extraction.extract(userId, dto.message, dto.timezone, dto.localIsoDateTime, recentMessages);
    const replies = await this.executor.execute(userId, extraction, dto.timezone, userMessage.id);

    const assistantMessages = await this.prisma.$transaction(
      replies.map((reply) =>
        this.prisma.chatMessage.create({
          data: {
            conversationId: conversation.id,
            userId,
            role: 'ASSISTANT',
            type: reply.type,
            content: reply.content,
            metadata: toInputJson(reply.metadata),
            replyToMessageId: userMessage.id,
          },
        }),
      ),
    );

    await this.prisma.chatConversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } });

    return { userMessage, assistantMessages };
  }

  async editMessage(userId: string, messageId: string, content: string) {
    const message = await this.prisma.chatMessage.findFirst({ where: { id: messageId, userId, role: 'USER' } });
    if (!message) throw new NotFoundException('Message not found');
    return this.prisma.chatMessage.update({ where: { id: messageId }, data: { content, isEdited: true } });
  }

  async deleteMessage(userId: string, messageId: string) {
    const message = await this.prisma.chatMessage.findFirst({ where: { id: messageId, userId } });
    if (!message) throw new NotFoundException('Message not found');
    await this.prisma.chatMessage.update({ where: { id: messageId }, data: { isDeleted: true } });
  }
}
