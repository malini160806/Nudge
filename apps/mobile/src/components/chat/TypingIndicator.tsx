import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, withDelay, withRepeat, withSequence, withTiming, useAnimatedStyle } from 'react-native-reanimated';

function Dot({ delay }: { delay: number }) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0.3, { duration: 300 })), -1, false));
  }, [delay, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style} className="w-1.5 h-1.5 rounded-full bg-muted dark:bg-dark-muted" />;
}

export function TypingIndicator() {
  return (
    <View className="self-start bg-bubble-assistant dark:bg-dark-surface border border-border dark:border-dark-border rounded-bubble rounded-tl-sm px-4 py-3 flex-row gap-1.5 mb-1.5">
      <Dot delay={0} />
      <Dot delay={150} />
      <Dot delay={300} />
    </View>
  );
}
