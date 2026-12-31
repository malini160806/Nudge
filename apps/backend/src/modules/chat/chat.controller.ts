import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { ChatRequestSchema, type ChatRequest } from '@nudge/shared';
import { ChatService } from './chat.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

const ListMessagesQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

const EditMessageSchema = z.object({ content: z.string().min(1).max(2000) });

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('conversation')
  getDefaultConversation(@CurrentUser() user: AuthenticatedUser) {
    return this.chat.getOrCreateDefaultConversation(user.id);
  }

  @Get('conversations/:id/messages')
  listMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') conversationId: string,
    @Query({ schema: ListMessagesQuerySchema }) query: z.infer<typeof ListMessagesQuerySchema>,
  ) {
    return this.chat.listMessages(user.id, conversationId, query.cursor, query.limit);
  }

  @Post('messages')
  sendMessage(@CurrentUser() user: AuthenticatedUser, @Body({ schema: ChatRequestSchema }) body: ChatRequest) {
    return this.chat.sendMessage(user.id, body);
  }

  @Patch('messages/:id')
  editMessage(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body({ schema: EditMessageSchema }) body: { content: string }) {
    return this.chat.editMessage(user.id, id, body.content);
  }

  @Delete('messages/:id')
  deleteMessage(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.chat.deleteMessage(user.id, id);
  }
}
