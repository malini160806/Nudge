import { View, Text, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Bell, Calendar, Check, Pencil, Trash2 } from 'lucide-react-native';
import type { ChatMessageDto } from '../../api/chat';
import { useTaskQuery, useCompleteTask, useDeleteTask } from '../../hooks/useTasks';
import { categoryColor } from '../../theme/colors';
import { formatTaskTime } from '../../utils/date';

export function TaskCardMessage({ message }: { message: ChatMessageDto }) {
  const taskId = (message.metadata as { taskId?: string } | null)?.taskId;
  const { data: task } = useTaskQuery(taskId);
  const complete = useCompleteTask();
  const remove = useDeleteTask();

  return (
    <View className="self-start max-w-[88%] mb-1.5">
      <View className="bg-surface dark:bg-dark-surface rounded-bubble rounded-tl-sm border border-border dark:border-dark-border overflow-hidden">
        <View className="px-3.5 pt-2.5 pb-1">
          <Text className="text-ink dark:text-dark-ink text-[14px]">{message.content}</Text>
        </View>

        {task && (
          <View className="px-3.5 pb-3 pt-1 border-t border-border dark:border-dark-border mt-1">
            <Text className={`font-sans-semibold text-[15px] mb-1 ${task.status === 'COMPLETED' ? 'text-muted line-through' : 'text-ink dark:text-dark-ink'}`}>
              {task.title}
            </Text>

            <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
              {task.dueAt && (
                <View className="flex-row items-center gap-1">
                  <Calendar size={13} color="#74847E" />
                  <Text className="text-xs text-muted dark:text-dark-muted">{formatTaskTime(task.dueAt)}</Text>
                </View>
              )}
              {task.reminders.length > 0 && (
                <View className="flex-row items-center gap-1">
                  <Bell size={13} color="#74847E" />
                  <Text className="text-xs text-muted dark:text-dark-muted">
                    {task.reminders.map((r) => (r.minutesBeforeDue ? `${r.minutesBeforeDue}m before` : 'at deadline')).join(', ')}
                  </Text>
                </View>
              )}
              {task.category && (
                <Text className="text-xs font-sans-medium" style={{ color: categoryColor[task.category.name] ?? '#128C7E' }}>
                  {task.category.name}
                </Text>
              )}
            </View>

            <View className="flex-row gap-2 mt-3">
              <Pressable
                onPress={() => complete.mutate(task.id)}
                disabled={task.status === 'COMPLETED'}
                className={`flex-row items-center gap-1 rounded-full px-3 py-1.5 ${task.status === 'COMPLETED' ? 'bg-success/20' : 'bg-primary'}`}
              >
                <Check size={13} color={task.status === 'COMPLETED' ? '#22C55E' : '#fff'} />
                <Text className={`text-xs font-sans-semibold ${task.status === 'COMPLETED' ? 'text-success' : 'text-white'}`}>
                  {task.status === 'COMPLETED' ? 'Completed' : 'Complete'}
                </Text>
              </Pressable>
              <Pressable onPress={() => router.push(`/task/${task.id}`)} className="flex-row items-center gap-1 rounded-full px-3 py-1.5 border border-border dark:border-dark-border">
                <Pencil size={13} color="#74847E" />
                <Text className="text-xs font-sans-medium text-ink dark:text-dark-ink">Edit</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Alert.alert('Delete task?', task.title, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(task.id) },
                  ])
                }
                className="flex-row items-center gap-1 rounded-full px-3 py-1.5 border border-border dark:border-dark-border"
              >
                <Trash2 size={13} color="#EF4444" />
                <Text className="text-xs font-sans-medium text-danger">Delete</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
