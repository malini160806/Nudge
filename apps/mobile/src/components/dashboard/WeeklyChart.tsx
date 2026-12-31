import { View, Text } from 'react-native';
import type { TaskDto } from '@nudge/shared';
import { dayjs } from '../../utils/date';

export function WeeklyChart({ tasks }: { tasks: TaskDto[] }) {
  const days = Array.from({ length: 7 }, (_, i) => dayjs().subtract(6 - i, 'day'));

  const counts = days.map((d) => tasks.filter((t) => t.completedAt && dayjs(t.completedAt).isSame(d, 'day')).length);
  const max = Math.max(...counts, 1);

  return (
    <View className="bg-surface dark:bg-dark-surface rounded-card border border-border dark:border-dark-border p-4">
      <Text className="font-sans-semibold text-ink dark:text-dark-ink text-sm mb-3">Weekly productivity</Text>
      <View className="flex-row items-end justify-between h-24 gap-2">
        {days.map((d, i) => {
          const heightPct = counts[i] === 0 ? 4 : Math.max(12, (counts[i] / max) * 100);
          const isToday = d.isSame(dayjs(), 'day');
          return (
            <View key={d.format('YYYY-MM-DD')} className="flex-1 items-center gap-1.5">
              <View className="w-full items-center justify-end" style={{ height: 72 }}>
                <View
                  className={`w-full rounded-full ${isToday ? 'bg-primary' : 'bg-primary/30'}`}
                  style={{ height: `${heightPct}%`, minHeight: 4 }}
                />
              </View>
              <Text className={`text-[10px] ${isToday ? 'text-primary font-sans-semibold' : 'text-muted dark:text-dark-muted'}`}>{d.format('dd')[0]}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
