import { View, Text, Pressable } from 'react-native';
import { dayjs } from '../../utils/date';
import type { TaskDto } from '@nudge/shared';

interface MonthGridProps {
  month: ReturnType<typeof dayjs>;
  selected: ReturnType<typeof dayjs>;
  onSelect: (date: ReturnType<typeof dayjs>) => void;
  tasks: TaskDto[];
}

export function MonthGrid({ month, selected, onSelect, tasks }: MonthGridProps) {
  const startOfMonth = month.startOf('month');
  const startOffset = startOfMonth.day();
  const daysInMonth = month.daysInMonth();
  const cells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, i) => {
    const dayNum = i - startOffset + 1;
    return dayNum >= 1 && dayNum <= daysInMonth ? startOfMonth.date(dayNum) : null;
  });

  const taskDates = new Set(tasks.filter((t) => t.dueAt).map((t) => dayjs(t.dueAt).format('YYYY-MM-DD')));

  return (
    <View>
      <View className="flex-row mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} className="flex-1 text-center text-[11px] text-muted dark:text-dark-muted font-sans-medium">
            {d}
          </Text>
        ))}
      </View>
      <View className="flex-row flex-wrap">
        {cells.map((date, i) => {
          const isSelected = date && date.isSame(selected, 'day');
          const isToday = date && date.isSame(dayjs(), 'day');
          const hasTasks = date && taskDates.has(date.format('YYYY-MM-DD'));

          return (
            <Pressable key={i} disabled={!date} onPress={() => date && onSelect(date)} style={{ width: `${100 / 7}%` }} className="aspect-square items-center justify-center py-1">
              {date && (
                <View className={`w-9 h-9 rounded-full items-center justify-center ${isSelected ? 'bg-primary' : isToday ? 'bg-primary/10' : ''}`}>
                  <Text className={`text-sm ${isSelected ? 'text-white font-sans-semibold' : isToday ? 'text-primary font-sans-semibold' : 'text-ink dark:text-dark-ink'}`}>
                    {date.date()}
                  </Text>
                </View>
              )}
              {hasTasks && !isSelected && <View className="w-1 h-1 rounded-full bg-primary mt-0.5" />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
