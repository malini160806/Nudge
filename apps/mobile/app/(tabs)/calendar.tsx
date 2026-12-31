import { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Repeat, CalendarDays } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTasksQuery } from '../../src/hooks/useTasks';
import { MonthGrid } from '../../src/components/calendar/MonthGrid';
import { TaskCard } from '../../src/components/tasks/TaskCard';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { dayjs } from '../../src/utils/date';

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { data: tasks = [] } = useTasksQuery();
  const [month, setMonth] = useState(dayjs().startOf('month'));
  const [selected, setSelected] = useState(dayjs());

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dueAt && dayjs(t.dueAt).isSame(selected, 'day')).sort((a, b) => dayjs(a.dueAt).diff(dayjs(b.dueAt))),
    [tasks, selected],
  );

  const recurringTasks = useMemo(() => tasks.filter((t) => t.recurrenceRuleId && t.status !== 'COMPLETED'), [tasks]);

  const upcoming = useMemo(
    () =>
      tasks
        .filter((t) => t.dueAt && dayjs(t.dueAt).isAfter(dayjs()) && t.status !== 'COMPLETED')
        .sort((a, b) => dayjs(a.dueAt).diff(dayjs(b.dueAt)))
        .slice(0, 5),
    [tasks],
  );

  return (
    <ScrollView className="flex-1 bg-background dark:bg-dark-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24 }}>
      <View className="px-4 flex-row items-center justify-between mb-3">
        <Text className="font-heading text-xl text-ink dark:text-dark-ink">Calendar</Text>
        <Pressable onPress={() => router.push('/(tabs)/chat')}>
          <Text className="text-primary text-sm font-sans-medium">+ Quick add</Text>
        </Pressable>
      </View>

      <View className="mx-4 bg-surface dark:bg-dark-surface rounded-card border border-border dark:border-dark-border p-4">
        <View className="flex-row items-center justify-between mb-3">
          <Pressable onPress={() => setMonth(month.subtract(1, 'month'))} hitSlop={8}>
            <ChevronLeft size={20} color="#128C7E" />
          </Pressable>
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-[15px]">{month.format('MMMM YYYY')}</Text>
          <Pressable onPress={() => setMonth(month.add(1, 'month'))} hitSlop={8}>
            <ChevronRight size={20} color="#128C7E" />
          </Pressable>
        </View>
        <MonthGrid month={month} selected={selected} onSelect={setSelected} tasks={tasks} />
      </View>

      <View className="mx-4 mt-5">
        <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-2">{selected.format('dddd, MMMM D')}</Text>
        {dayTasks.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Nothing on this day" />
        ) : (
          <View className="gap-2">
            {dayTasks.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </View>
        )}
      </View>

      {recurringTasks.length > 0 && (
        <View className="mx-4 mt-5">
          <View className="flex-row items-center gap-1.5 mb-2">
            <Repeat size={14} color="#74847E" />
            <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm">Recurring tasks</Text>
          </View>
          <View className="gap-2">
            {recurringTasks.slice(0, 5).map((t) => (
              <TaskCard key={t.id} task={t} compact />
            ))}
          </View>
        </View>
      )}

      {upcoming.length > 0 && (
        <View className="mx-4 mt-5">
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-2">Upcoming deadlines</Text>
          <View className="gap-2">
            {upcoming.map((t) => (
              <TaskCard key={t.id} task={t} compact />
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}
