import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import type { ChatMessageDto } from '../../api/chat';
import { useTasksQuery } from '../../hooks/useTasks';
import { formatTaskTime } from '../../utils/date';

export function TaskListMessage({ message }: { message: ChatMessageDto }) {
  const taskIds = (message.metadata as { taskIds?: string[] } | null)?.taskIds ?? [];
  const { data: allTasks = [] } = useTasksQuery();
  const tasks = allTasks.filter((t) => taskIds.includes(t.id));

  return (
    <View className="self-start max-w-[88%] mb-1.5 bg-surface dark:bg-dark-surface rounded-bubble rounded-tl-sm border border-border dark:border-dark-border px-3.5 py-2.5">
      <Text className="text-ink dark:text-dark-ink text-[14px] mb-2">{message.content}</Text>
      {tasks.slice(0, 6).map((task) => (
        <Pressable key={task.id} onPress={() => router.push(`/task/${task.id}`)} className="flex-row items-center justify-between py-1.5 border-t border-border/60 dark:border-dark-border/60">
          <Text numberOfLines={1} className={`flex-1 text-[13px] ${task.status === 'COMPLETED' ? 'text-muted line-through' : 'text-ink dark:text-dark-ink'}`}>
            {task.title}
          </Text>
          {task.dueAt && <Text className="text-[11px] text-muted dark:text-dark-muted ml-2">{formatTaskTime(task.dueAt)}</Text>}
        </Pressable>
      ))}
    </View>
  );
}
