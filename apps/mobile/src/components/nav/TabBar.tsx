import { View, Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { LayoutGrid, Calendar, MessageCircle, ListChecks, User } from 'lucide-react-native';

const ICONS: Record<string, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  calendar: Calendar,
  chat: MessageCircle,
  tasks: ListChecks,
  profile: User,
};

const LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  calendar: 'Calendar',
  chat: 'Chat',
  tasks: 'Tasks',
  profile: 'Profile',
};

interface TabBarProps {
  state: { index: number; routes: Array<{ key: string; name: string }> };
  navigateToTab: (routeKey: string) => void;
}

export function TabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-row bg-surface dark:bg-dark-surface border-t border-border dark:border-dark-border"
      style={{ paddingBottom: Math.max(insets.bottom, 10), paddingTop: 10 }}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const Icon = ICONS[route.name] ?? LayoutGrid;
        const isChat = route.name === 'chat';

        const onPress = () => {
          Haptics.selectionAsync().catch(() => undefined);
          navigateToTab(route.key);
        };

        if (isChat) {
          return (
            <Pressable key={route.key} onPress={onPress} className="flex-1 items-center">
              <View
                className={`w-14 h-14 rounded-full items-center justify-center -mt-7 ${isFocused ? 'bg-primary-dark' : 'bg-primary'}`}
                style={{ shadowColor: '#128C7E', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
              >
                <Icon size={26} color="#fff" />
              </View>
              <Text className="text-[11px] font-sans-medium text-primary mt-1">Chat</Text>
            </Pressable>
          );
        }

        return (
          <Pressable key={route.key} onPress={onPress} className="flex-1 items-center gap-1">
            <Icon size={23} color={isFocused ? '#128C7E' : '#74847E'} />
            <Text className={`text-[11px] font-sans-medium ${isFocused ? 'text-primary' : 'text-muted dark:text-dark-muted'}`}>{LABELS[route.name]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
