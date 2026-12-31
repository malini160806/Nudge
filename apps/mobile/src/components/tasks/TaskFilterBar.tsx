import { ScrollView } from 'react-native';
import { Chip } from '../ui/Chip';
import type { TaskView } from '../../api/tasks';

const FILTERS: Array<{ key: TaskView; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
  { key: 'high_priority', label: 'High priority' },
  { key: 'unscheduled', label: 'Unscheduled' },
];

interface TaskFilterBarProps {
  value: TaskView;
  onChange: (view: TaskView) => void;
}

export function TaskFilterBar({ value, onChange }: TaskFilterBarProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 py-2 items-center">
      {FILTERS.map((f) => (
        <Chip key={f.key} label={f.label} active={value === f.key} onPress={() => onChange(f.key)} />
      ))}
    </ScrollView>
  );
}
