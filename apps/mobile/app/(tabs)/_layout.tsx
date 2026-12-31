import { Tabs } from 'expo-router';
import { TabBar } from '../../src/components/nav/TabBar';
import { useAutoSync } from '../../src/hooks/useAutoSync';

export default function TabsLayout() {
  useAutoSync();

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="tasks" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
