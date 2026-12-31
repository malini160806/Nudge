import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Bell, Check, Clock, MoreHorizontal, Pin } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import type { TaskDto } from '@nudge/shared';
import { priorityColor, categoryColor } from '../../theme/colors';
import { formatTaskTime, remainingLabel } from '../../utils/date';
import { useCompleteTask } from '../../hooks/useTasks';
import { TaskActionsMenu } from './TaskActionsMenu';

interface TaskCardProps {
  task: TaskDto;
  compact?: boolean;
}

export function TaskCard({ task, compact }: TaskCardProps) {
  const complete = useCompleteTask();
  const [menuOpen, setMenuOpen] = useState(false);
  const isDone = task.status === 'COMPLETED';
  const catColor = task.category ? categoryColor[task.category.name] ?? '#128C7E' : '#128C7E';

  return (
    <Pressable
      onPress={() => router.push(`/task/${task.id}`)}
      className="bg-surface dark:bg-dark-surface rounded-card px-4 py-3.5 flex-row items-start gap-3 border border-border dark:border-dark-border"
      style={{ shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 }}
    >
      <Pressable
        onPress={() => {
          if (!isDone) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
            complete.mutate(task.id);
          }
        }}
        hitSlop={8}
        className={`w-6 h-6 rounded-full border-2 items-center justify-center mt-0.5 ${
          isDone ? 'bg-success border-success' : 'border-muted dark:border-dark-muted'
        }`}
      >
        {isDone && <Check size={14} color="#fff" />}
      </Pressable>

      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          {task.isPinned && <Pin size={12} color="#74847E" />}
          <Text
            numberOfLines={1}
            className={`flex-1 font-sans-semibold text-[15px] ${isDone ? 'text-muted dark:text-dark-muted line-through' : 'text-ink dark:text-dark-ink'}`}
          >
            {task.title}
          </Text>
        </View>

        {!compact && (
          <View className="flex-row items-center flex-wrap gap-x-2 gap-y-1 mt-1.5">
            {task.category && (
              <View className="flex-row items-center gap-1 rounded-full px-2 py-0.5" style={{ backgroundColor: `${catColor}1A` }}>
                <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: catColor }} />
                <Text className="text-xs font-sans-medium" style={{ color: catColor }}>
                  {task.category.name}
                </Text>
              </View>
            )}
            {task.dueAt && (
              <View className="flex-row items-center gap-1">
                <Clock size={12} color="#74847E" />
                <Text className="text-xs text-muted dark:text-dark-muted">{formatTaskTime(task.dueAt)}</Text>
              </View>
            )}
            {task.reminders.length > 0 && <Bell size={12} color="#74847E" />}
          </View>
        )}

        {!compact && !isDone && task.dueAt && (
          <Text className={`text-xs mt-1 font-sans-medium ${task.isOverdue ? 'text-danger' : 'text-muted dark:text-dark-muted'}`}>
            {remainingLabel(task.dueAt)}
          </Text>
        )}
      </View>

      <View className="items-end gap-2">
        <View className="w-2 h-2 rounded-full mt-1.5" style={{ backgroundColor: priorityColor[task.priority] }} />
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={8}>
          <MoreHorizontal size={18} color="#74847E" />
        </Pressable>
      </View>

      <TaskActionsMenu task={task} visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </Pressable>
  );
}
