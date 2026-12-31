import { useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Check, Pin, Plus, Trash2, X } from 'lucide-react-native';
import { useTaskQuery, useUpdateTask, useDeleteTask, useCompleteTask, usePinTask } from '../../src/hooks/useTasks';
import { Button } from '../../src/components/ui/Button';
import { Chip } from '../../src/components/ui/Chip';
import { priorityColor } from '../../src/theme/colors';
import { formatTaskTime } from '../../src/utils/date';
import { tasksApi } from '../../src/api/tasks';
import { taskRepository } from '../../src/db/taskRepository';
import { useQueryClient } from '@tanstack/react-query';

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export default function TaskDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: task } = useTaskQuery(id);
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const complete = useCompleteTask();
  const pin = usePinTask();
  const queryClient = useQueryClient();

  const [showPicker, setShowPicker] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');
  const [title, setTitle] = useState(task?.title ?? '');
  const [editingTitle, setEditingTitle] = useState(false);

  if (!task) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-dark-background">
        <Text className="text-muted dark:text-dark-muted">Task not found.</Text>
      </View>
    );
  }

  const addSubtask = async () => {
    if (!newSubtask.trim()) return;
    const result = await tasksApi.addSubtask(task.id, newSubtask.trim());
    await taskRepository.upsert(result);
    queryClient.invalidateQueries({ queryKey: ['tasks', task.id] });
    setNewSubtask('');
  };

  const toggleSubtask = async (subtaskId: string, isCompleted: boolean) => {
    const result = await tasksApi.updateSubtask(task.id, subtaskId, { isCompleted });
    await taskRepository.upsert(result);
    queryClient.invalidateQueries({ queryKey: ['tasks', task.id] });
  };

  return (
    <View className="flex-1 bg-background dark:bg-dark-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 py-2">
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={22} color="#172B26" />
        </Pressable>
        <View className="flex-row gap-4">
          <Pressable onPress={() => pin.mutate({ id: task.id, isPinned: !task.isPinned })} hitSlop={10}>
            <Pin size={20} color={task.isPinned ? '#128C7E' : '#74847E'} fill={task.isPinned ? '#128C7E' : 'none'} />
          </Pressable>
          <Pressable
            onPress={() =>
              Alert.alert('Delete task?', task.title, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => { remove.mutate(task.id); router.back(); } },
              ])
            }
            hitSlop={10}
          >
            <Trash2 size={20} color="#EF4444" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {editingTitle ? (
          <TextInput
            value={title}
            onChangeText={setTitle}
            autoFocus
            onBlur={() => {
              setEditingTitle(false);
              if (title.trim() && title !== task.title) update.mutate({ id: task.id, dto: { title: title.trim() } });
            }}
            className="font-heading text-xl text-ink dark:text-dark-ink border-b border-primary pb-1"
          />
        ) : (
          <Pressable onPress={() => { setTitle(task.title); setEditingTitle(true); }}>
            <Text className={`font-heading text-xl ${task.status === 'COMPLETED' ? 'text-muted line-through' : 'text-ink dark:text-dark-ink'}`}>{task.title}</Text>
          </Pressable>
        )}

        <View className="flex-row items-center gap-2 mt-4">
          {PRIORITIES.map((p) => (
            <Chip key={p} label={p} active={task.priority === p} onPress={() => update.mutate({ id: task.id, dto: { priority: p } })} />
          ))}
        </View>

        <Pressable onPress={() => setShowPicker(true)} className="flex-row items-center gap-2 mt-4 bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-2xl px-4 py-3">
          <Calendar size={16} color="#74847E" />
          <Text className="text-ink dark:text-dark-ink text-sm">{task.dueAt ? formatTaskTime(task.dueAt) : 'Set a deadline'}</Text>
        </Pressable>

        {showPicker && (
          <DateTimePicker
            value={task.dueAt ? new Date(task.dueAt) : new Date()}
            mode="datetime"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, date) => {
              setShowPicker(false);
              if (date) update.mutate({ id: task.id, dto: { dueAt: date.toISOString() } });
            }}
          />
        )}

        <View className="mt-5">
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-2">Subtasks</Text>
          {task.subtasks.map((s) => (
            <Pressable key={s.id} onPress={() => toggleSubtask(s.id, !s.isCompleted)} className="flex-row items-center gap-2 py-2">
              <View className={`w-5 h-5 rounded-full border-2 items-center justify-center ${s.isCompleted ? 'bg-success border-success' : 'border-muted'}`}>
                {s.isCompleted && <Check size={11} color="#fff" />}
              </View>
              <Text className={`text-sm ${s.isCompleted ? 'text-muted line-through' : 'text-ink dark:text-dark-ink'}`}>{s.title}</Text>
            </Pressable>
          ))}
          <View className="flex-row items-center gap-2 mt-1">
            <TextInput
              value={newSubtask}
              onChangeText={setNewSubtask}
              placeholder="Add a subtask"
              placeholderTextColor="#74847E"
              onSubmitEditing={addSubtask}
              className="flex-1 bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-xl px-3 py-2 text-ink dark:text-dark-ink text-sm"
            />
            <Pressable onPress={addSubtask} className="w-9 h-9 rounded-full bg-primary items-center justify-center">
              <Plus size={16} color="#fff" />
            </Pressable>
          </View>
        </View>

        {task.reminders.length > 0 && (
          <View className="mt-5">
            <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-2">Reminders</Text>
            {task.reminders.map((r) => (
              <Text key={r.id} className="text-sm text-muted dark:text-dark-muted">
                {r.minutesBeforeDue ? `${r.minutesBeforeDue} minutes before` : 'At deadline'}
              </Text>
            ))}
          </View>
        )}

        <View className="flex-row items-center gap-1.5 mt-2">
          <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: priorityColor[task.priority] }} />
          <Text className="text-xs text-muted dark:text-dark-muted">{task.priority} priority</Text>
        </View>
      </ScrollView>

      <View className="px-4 pb-6">
        <Button
          label={task.status === 'COMPLETED' ? 'Completed' : 'Mark complete'}
          disabled={task.status === 'COMPLETED'}
          onPress={() => complete.mutate(task.id)}
        />
      </View>
    </View>
  );
}
