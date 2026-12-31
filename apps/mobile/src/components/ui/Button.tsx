import { Pressable, Text, ActivityIndicator, type PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  size?: 'sm' | 'md';
}

const VARIANT_STYLES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary active:bg-primary-dark',
  secondary: 'bg-surface border border-border active:bg-background dark:bg-dark-surface dark:border-dark-border',
  ghost: 'bg-transparent active:bg-black/5 dark:active:bg-white/5',
  danger: 'bg-danger active:bg-danger/80',
};

const VARIANT_TEXT: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'text-white',
  secondary: 'text-ink dark:text-dark-ink',
  ghost: 'text-primary',
  danger: 'text-white',
};

export function Button({ label, variant = 'primary', loading, size = 'md', disabled, onPress, ...rest }: ButtonProps) {
  const padding = size === 'sm' ? 'px-3 py-2' : 'px-4 py-3';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={(e) => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress?.(e);
      }}
      className={`rounded-2xl ${padding} items-center justify-center flex-row gap-2 ${VARIANT_STYLES[variant]} ${disabled ? 'opacity-50' : ''}`}
      {...rest}
    >
      {loading && <ActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? '#fff' : '#128C7E'} />}
      <Text className={`font-sans-semibold ${size === 'sm' ? 'text-sm' : 'text-base'} ${VARIANT_TEXT[variant]}`}>{label}</Text>
    </Pressable>
  );
}
