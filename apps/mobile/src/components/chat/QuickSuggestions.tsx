import { ScrollView } from 'react-native';
import { Chip } from '../ui/Chip';

const SUGGESTIONS = ["What's pending today?", 'Show overdue tasks', 'Plan my tomorrow', 'Add a reminder', 'Show completed tasks', 'What should I do next?'];

export function QuickSuggestions({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 pb-2 items-center">
      {SUGGESTIONS.map((s) => (
        <Chip key={s} label={s} onPress={() => onSelect(s)} />
      ))}
    </ScrollView>
  );
}
