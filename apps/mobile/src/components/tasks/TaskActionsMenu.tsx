import { Modal, View, Text, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Pin, PinOff, Pencil, Trash2, Clock } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import type { TaskDto } from '@nudge/shared';
import { usePinTask, useDeleteTask, useUpdateTask } from '../../hooks/useTasks';

interface TaskActionsMenuProps {
  task: TaskDto;
  visible: boolean;
  onClose: () => void;
}

export function TaskActionsMenu({ task, visible, onClose }: TaskActionsMenuProps) {
  const pin = usePinTask();
  const remove = useDeleteTask();
  const update = useUpdateTask();

  function run(action: () => void) {
    Haptics.selectionAsync().catch(() => undefined);
    action();
    onClose();
  }

  function snooze(minutes: number) {
    const base = task.dueAt && new Date(task.dueAt).getTime() > Date.now() ? new Date(task.dueAt).getTime() : Date.now();
    update.mutate({ id: task.id, dto: { dueAt: new Date(base + minutes * 60_000).toISOString() } });
  }

  const actions: Array<{ key: string; icon: typeof Pin; label: string; destructive?: boolean; onPress: () => void }> = [
    {
      key: 'pin',
      icon: task.isPinned ? PinOff : Pin,
      label: task.isPinned ? 'Unpin' : 'Pin to top',
      onPress: () => pin.mutate({ id: task.id, isPinned: !task.isPinned }),
    },
    {
      key: 'edit',
      icon: Pencil,
      label: 'Edit task',
      onPress: () => router.push(`/task/${task.id}`),
    },
    ...(task.status !== 'COMPLETED'
      ? [{ key: 'snooze', icon: Clock, label: 'Snooze 30 minutes', onPress: () => snooze(30) }]
      : []),
    {
      key: 'delete',
      icon: Trash2,
      label: 'Delete task',
      destructive: true,
      onPress: () => remove.mutate(task.id),
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40 justify-end" onPress={onClose}>
        <Pressable className="bg-surface dark:bg-dark-surface rounded-t-3xl pb-6 pt-2" onPress={(e) => e.stopPropagation()}>
          <View className="w-10 h-1 rounded-full bg-border dark:bg-dark-border self-center my-2.5" />
          <Text numberOfLines={1} className="text-center text-sm font-sans-medium text-muted dark:text-dark-muted px-6 mb-2">
            {task.title}
          </Text>
          {actions.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => run(action.onPress)}
              className="flex-row items-center gap-3 px-6 py-3.5 active:bg-background dark:active:bg-dark-background"
            >
              <action.icon size={18} color={action.destructive ? '#EF4444' : '#172B26'} />
              <Text className={`text-[15px] ${action.destructive ? 'text-danger' : 'text-ink dark:text-dark-ink'}`}>{action.label}</Text>
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
