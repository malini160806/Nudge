import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { AlertTriangle, Clock, Flame, ListTodo } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useDashboard } from '../../src/hooks/useDashboard';
import { ProgressRing } from '../../src/components/dashboard/ProgressRing';
import { WeeklyChart } from '../../src/components/dashboard/WeeklyChart';
import { TaskCard } from '../../src/components/tasks/TaskCard';
import { Button } from '../../src/components/ui/Button';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { dayjs } from '../../src/utils/date';
import { useTasksQuery, useCompleteTask, useUpdateTask } from '../../src/hooks/useTasks';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatPill({ icon: Icon, label, value, tint }: { icon: typeof Clock; label: string; value: number; tint: string }) {
  return (
    <View className="flex-1 bg-surface dark:bg-dark-surface rounded-card border border-border dark:border-dark-border px-3 py-3 items-start gap-1">
      <View className="w-7 h-7 rounded-full items-center justify-center" style={{ backgroundColor: `${tint}1A` }}>
        <Icon size={15} color={tint} />
      </View>
      <Text className="text-lg font-sans-bold text-ink dark:text-dark-ink">{value}</Text>
      <Text className="text-[11px] text-muted dark:text-dark-muted">{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const [refreshing, setRefreshing] = useState(false);
  const { todayTasks, completedToday, progressPercent, nextTask, overdueTasks, highPriorityTasks, pendingTasks, refetch } = useDashboard();
  const { data: allTasks = [] } = useTasksQuery();
  const complete = useCompleteTask();
  const update = useUpdateTask();

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  const timeline = [...todayTasks].sort((a, b) => dayjs(a.dueAt).diff(dayjs(b.dueAt)));

  return (
    <ScrollView
      className="flex-1 bg-background dark:bg-dark-background"
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#128C7E" />}
    >
      <View className="px-4">
        <Text className="font-heading text-xl text-ink dark:text-dark-ink">
          {greeting()}, {user?.name?.split(' ')[0] ?? 'there'}
        </Text>
        <Text className="text-muted dark:text-dark-muted text-sm mt-0.5">{dayjs().format('dddd, MMMM D')}</Text>
        <Text className="text-ink dark:text-dark-ink text-sm mt-2">
          You have {todayTasks.length} task{todayTasks.length === 1 ? '' : 's'} planned for today.
        </Text>
      </View>

      <View className="flex-row items-center bg-surface dark:bg-dark-surface rounded-card border border-border dark:border-dark-border mx-4 mt-4 p-4 gap-4">
        <ProgressRing percent={progressPercent} />
        <View className="flex-1">
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm">Today's Progress</Text>
          <Text className="text-muted dark:text-dark-muted text-xs mt-0.5">
            {completedToday}/{todayTasks.length} completed
          </Text>
        </View>
      </View>

      <View className="flex-row gap-3 px-4 mt-4">
        <StatPill icon={ListTodo} label="Pending" value={pendingTasks} tint="#128C7E" />
        <StatPill icon={AlertTriangle} label="Overdue" value={overdueTasks.length} tint="#EF4444" />
        <StatPill icon={Flame} label="High priority" value={highPriorityTasks.length} tint="#F59E0B" />
      </View>

      {nextTask && (
        <View className="mx-4 mt-5">
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-2">Up Next</Text>
          <TaskCard task={nextTask} />
          <View className="flex-row gap-2 mt-2">
            <View className="flex-1">
              <Button label="Complete" size="sm" onPress={() => complete.mutate(nextTask.id)} />
            </View>
            <View className="flex-1">
              <Button
                label="Snooze"
                variant="secondary"
                size="sm"
                onPress={() => {
                  const base = nextTask.dueAt && new Date(nextTask.dueAt).getTime() > Date.now() ? new Date(nextTask.dueAt).getTime() : Date.now();
                  update.mutate({ id: nextTask.id, dto: { dueAt: new Date(base + 15 * 60_000).toISOString() } });
                }}
              />
            </View>
          </View>
        </View>
      )}

      <View className="mx-4 mt-5">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm">Today's Timeline</Text>
          <Pressable onPress={() => router.push('/(tabs)/tasks')}>
            <Text className="text-xs text-primary font-sans-medium">See all</Text>
          </Pressable>
        </View>
        {timeline.length === 0 ? (
          <EmptyState icon={ListTodo} title="Nothing scheduled today" subtitle="Ask Nudge in chat to plan your day." />
        ) : (
          <View className="gap-2">
            {timeline.slice(0, 5).map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </View>
        )}
      </View>

      <View className="mx-4 mt-5">
        <WeeklyChart tasks={allTasks} />
      </View>

      <View className="mx-4 mt-5">
        <Button label="Open chat to plan your day" variant="secondary" onPress={() => router.push('/(tabs)/chat')} />
      </View>
    </ScrollView>
  );
}
