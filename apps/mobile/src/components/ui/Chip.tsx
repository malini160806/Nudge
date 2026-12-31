import { Pressable, Text } from 'react-native';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
}

export function Chip({ label, active, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full px-3.5 py-2 border ${
        active ? 'bg-primary border-primary' : 'bg-surface border-border dark:bg-dark-surface dark:border-dark-border'
      }`}
    >
      <Text className={`text-sm font-sans-medium ${active ? 'text-white' : 'text-ink dark:text-dark-ink'}`}>{label}</Text>
    </Pressable>
  );
}
