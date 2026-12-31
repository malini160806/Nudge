import { useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Send, Mic, MessageCircle, CornerUpLeft, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useConversation, useChatMessages, useSendMessage } from '../../src/hooks/useChat';
import { useVoiceInput } from '../../src/hooks/useVoiceInput';
import { ChatBubble } from '../../src/components/chat/ChatBubble';
import { QuickSuggestions } from '../../src/components/chat/QuickSuggestions';
import { TypingIndicator } from '../../src/components/chat/TypingIndicator';
import { chatApi, type ChatMessageDto } from '../../src/api/chat';
import { chatRepository } from '../../src/db/chatRepository';
import { useQueryClient } from '@tanstack/react-query';

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: conversation } = useConversation();
  const { data: messages = [] } = useChatMessages(conversation?.id);
  const sendMessage = useSendMessage(conversation?.id);

  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessageDto | null>(null);
  const [editing, setEditing] = useState<ChatMessageDto | null>(null);
  const listRef = useRef<FlatList>(null);

  const voice = useVoiceInput((transcript) => setText((prev) => (prev ? `${prev} ${transcript}` : transcript)));

  useEffect(() => {
    if (messages.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }, [messages.length]);

  async function handleSend() {
    if (!text.trim()) return;
    const value = text.trim();
    const quoted = replyTo;
    setText('');
    setReplyTo(null);

    if (editing) {
      await chatApi.editMessage(editing.id, value);
      await chatRepository.upsert({ ...editing, content: value, isEdited: true });
      queryClient.invalidateQueries({ queryKey: ['chatMessages', conversation?.id] });
      setEditing(null);
      return;
    }

    if (quoted) {
      sendMessage.mutate({ text: value, quotedMessageId: quoted.id, quotedContent: quoted.content });
    } else {
      sendMessage.mutate(value);
    }
  }

  function handleLongPressUserMessage(message: ChatMessageDto) {
    Alert.alert('Message', undefined, [
      { text: 'Edit', onPress: () => { setEditing(message); setText(message.content); } },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await chatApi.deleteMessage(message.id);
          await chatRepository.remove(message.id);
          queryClient.invalidateQueries({ queryKey: ['chatMessages', conversation?.id] });
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
      className="flex-1 bg-background dark:bg-dark-background"
    >
      <View style={{ paddingTop: insets.top }} className="bg-surface dark:bg-dark-surface border-b border-border dark:border-dark-border px-4 pb-3 flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-full bg-primary items-center justify-center">
          <MessageCircle size={20} color="#fff" />
        </View>
        <View>
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-[15px]">Nudge</Text>
          <View className="flex-row items-center gap-1">
            <View className="w-1.5 h-1.5 rounded-full bg-success" />
            <Text className="text-[11px] text-muted dark:text-dark-muted">Always here for your tasks</Text>
          </View>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 12, flexGrow: 1 }}
        renderItem={({ item }) => (
          <Swipeable
            enabled={item.role === 'USER' || item.role === 'ASSISTANT'}
            renderLeftActions={() => (
              <View className="justify-center px-3">
                <CornerUpLeft size={18} color="#128C7E" />
              </View>
            )}
            onSwipeableWillOpen={() => {
              Haptics.selectionAsync().catch(() => undefined);
              setReplyTo(item);
            }}
          >
            <Pressable onLongPress={() => item.role === 'USER' && handleLongPressUserMessage(item)} delayLongPress={350}>
              <ChatBubble message={item} onQuickReply={(t) => sendMessage.mutate(t)} />
            </Pressable>
          </Swipeable>
        )}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20">
            <Text className="text-muted dark:text-dark-muted text-sm text-center">
              Tell me what you need to do — "Complete assignment by 12pm" or "Meeting tomorrow at 10am".
            </Text>
          </View>
        }
        ListFooterComponent={sendMessage.isPending ? <TypingIndicator /> : undefined}
      />

      <QuickSuggestions onSelect={(s) => sendMessage.mutate(s)} />

      {replyTo && (
        <View className="flex-row items-center justify-between bg-primary/5 mx-3 mb-1 px-3 py-2 rounded-xl">
          <Text numberOfLines={1} className="flex-1 text-xs text-ink dark:text-dark-ink">
            Replying to: {replyTo.content}
          </Text>
          <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
            <X size={14} color="#74847E" />
          </Pressable>
        </View>
      )}

      <View className="flex-row items-end gap-2 px-3 pb-3 pt-1" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className="flex-1 bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-3xl px-4 py-2 max-h-28">
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={editing ? 'Edit message…' : 'Message Nudge…'}
            placeholderTextColor="#74847E"
            multiline
            className="text-ink dark:text-dark-ink text-[15px] max-h-24"
          />
        </View>
        <Pressable
          onPress={voice.listening ? voice.stop : voice.start}
          className={`w-11 h-11 rounded-full items-center justify-center ${voice.listening ? 'bg-danger' : 'bg-surface dark:bg-dark-surface border border-border dark:border-dark-border'}`}
        >
          <Mic size={19} color={voice.listening ? '#fff' : '#74847E'} />
        </Pressable>
        <Pressable onPress={handleSend} disabled={!text.trim()} className={`w-11 h-11 rounded-full items-center justify-center ${text.trim() ? 'bg-primary' : 'bg-primary/40'}`}>
          <Send size={18} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
