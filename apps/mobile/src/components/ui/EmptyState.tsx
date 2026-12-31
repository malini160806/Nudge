import { View, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon: Icon, title, subtitle }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center mb-4">
        <Icon size={28} color="#128C7E" />
      </View>
      <Text className="text-ink dark:text-dark-ink font-sans-semibold text-base text-center">{title}</Text>
      {subtitle && <Text className="text-muted dark:text-dark-muted text-sm text-center mt-1">{subtitle}</Text>}
    </View>
  );
}
