import { View, Text, Pressable } from 'react-native';
import type { ChatMessageDto } from '../../api/chat';

export function ClarificationMessage({ message, onSelect }: { message: ChatMessageDto; onSelect?: (text: string) => void }) {
  const options = (message.metadata as { options?: string[] } | null)?.options ?? [];

  return (
    <View className="self-start max-w-[88%] mb-1.5 bg-surface dark:bg-dark-surface rounded-bubble rounded-tl-sm border border-border dark:border-dark-border px-3.5 py-2.5">
      <Text className="text-ink dark:text-dark-ink text-[15px] mb-2">{message.content}</Text>
      {options.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {options.map((opt) => (
            <Pressable key={opt} onPress={() => onSelect?.(opt)} className="rounded-full px-3 py-1.5 bg-primary/10">
              <Text className="text-xs font-sans-semibold text-primary">{opt}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
