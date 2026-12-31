import { useMemo, useState } from 'react';
import { View, Text, FlatList, RefreshControl, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { router } from 'expo-router';
import { Check, ListChecks, Plus, Search, Trash2 } from 'lucide-react-native';
import { useTasksQuery, useCompleteTask, useDeleteTask } from '../../src/hooks/useTasks';
import { TaskCard } from '../../src/components/tasks/TaskCard';
import { TaskFilterBar } from '../../src/components/tasks/TaskFilterBar';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { applyTaskView } from '../../src/utils/taskFilters';
import type { TaskView } from '../../src/api/tasks';
import type { TaskDto } from '@nudge/shared';

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const { data: tasks = [], isLoading, refetch } = useTasksQuery();
  const complete = useCompleteTask();
  const remove = useDeleteTask();
  const [view, setView] = useState<TaskView>('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    let result = applyTaskView(tasks, view);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q));
    }
    return result;
  }, [tasks, view, search]);

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function renderItem({ item }: { item: TaskDto }) {
    return (
      <Swipeable
        renderRightActions={() => (
          <View className="flex-row items-center">
            {item.status !== 'COMPLETED' && (
              <Pressable onPress={() => complete.mutate(item.id)} className="bg-success items-center justify-center w-16 h-full rounded-l-card">
                <Check size={20} color="#fff" />
              </Pressable>
            )}
            <Pressable onPress={() => remove.mutate(item.id)} className="bg-danger items-center justify-center w-16 h-full rounded-r-card">
              <Trash2 size={20} color="#fff" />
            </Pressable>
          </View>
        )}
      >
        <View className="mb-2">
          <TaskCard task={item} />
        </View>
      </Swipeable>
    );
  }

  return (
    <View className="flex-1 bg-background dark:bg-dark-background" style={{ paddingTop: insets.top }}>
      <View className="px-4 pt-2 pb-1 flex-row items-center justify-between">
        <Text className="font-heading text-xl text-ink dark:text-dark-ink">Tasks</Text>
        <Pressable onPress={() => router.push('/(tabs)/chat')} className="w-9 h-9 rounded-full bg-primary items-center justify-center">
          <Plus size={18} color="#fff" />
        </Pressable>
      </View>

      <View className="flex-row items-center bg-surface dark:bg-dark-surface border border-border dark:border-dark-border rounded-2xl mx-4 mt-2 px-3 py-2 gap-2">
        <Search size={16} color="#74847E" />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search tasks" placeholderTextColor="#74847E" className="flex-1 text-ink dark:text-dark-ink" />
      </View>

      <TaskFilterBar value={view} onChange={setView} />

      <FlatList
        data={filtered}
        keyExtractor={(t) => t.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#128C7E" />}
        ListEmptyComponent={
          !isLoading ? <EmptyState icon={ListChecks} title="No tasks here" subtitle="Try a different filter, or ask Nudge to add one." /> : undefined
        }
      />
    </View>
  );
}
