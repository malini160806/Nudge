import { View, Text } from 'react-native';
import dayjs from 'dayjs';
import type { ChatMessageDto } from '../../api/chat';
import { TaskCardMessage } from './TaskCardMessage';
import { TaskListMessage } from './TaskListMessage';
import { ClarificationMessage } from './ClarificationMessage';

interface ChatBubbleProps {
  message: ChatMessageDto;
  onQuickReply?: (text: string) => void;
}

export function ChatBubble({ message, onQuickReply }: ChatBubbleProps) {
  const isUser = message.role === 'USER';

  if (message.type === 'TASK_CARD') {
    return <TaskCardMessage message={message} />;
  }
  if (message.type === 'TASK_LIST' || message.type === 'SUMMARY') {
    return <TaskListMessage message={message} />;
  }
  if (message.type === 'CLARIFICATION') {
    return <ClarificationMessage message={message} onSelect={onQuickReply} />;
  }

  return (
    <View className={`max-w-[82%] mb-1.5 ${isUser ? 'self-end items-end' : 'self-start items-start'}`}>
      <View
        className={`rounded-bubble px-3.5 py-2.5 ${
          isUser ? 'bg-bubble-user dark:bg-dark-primary rounded-tr-sm' : 'bg-bubble-assistant dark:bg-dark-surface rounded-tl-sm border border-border dark:border-dark-border'
        }`}
        style={{ shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }}
      >
        {message.quotedContent && (
          <View className="border-l-2 border-primary/50 pl-2 mb-1.5">
            <Text numberOfLines={2} className="text-xs text-muted dark:text-dark-muted">
              {message.quotedContent}
            </Text>
          </View>
        )}
        <Text className="text-ink dark:text-dark-ink text-[15px] leading-5">{message.content}</Text>
      </View>
      <View className="flex-row items-center gap-1 mt-0.5 px-1">
        <Text className="text-[11px] text-muted dark:text-dark-muted">{dayjs(message.createdAt).format('h:mm A')}</Text>
        {message.isEdited && <Text className="text-[11px] text-muted dark:text-dark-muted">· edited</Text>}
      </View>
    </View>
  );
}
