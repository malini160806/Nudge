export const colors = {
  light: {
    primary: '#128C7E',
    primaryDark: '#075E54',
    background: '#F7F9F8',
    surface: '#FFFFFF',
    bubbleUser: '#D9FDD3',
    bubbleAssistant: '#FFFFFF',
    text: '#172B26',
    muted: '#74847E',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
    border: '#E4E9E7',
  },
  dark: {
    primary: '#25D366',
    primaryDark: '#128C7E',
    background: '#0B1413',
    surface: '#122320',
    bubbleUser: '#0B4A3F',
    bubbleAssistant: '#122320',
    text: '#EAF2F0',
    muted: '#8FA29C',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    border: '#1E322E',
  },
} as const;

export const priorityColor: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT', string> = {
  LOW: '#74847E',
  MEDIUM: '#128C7E',
  HIGH: '#F59E0B',
  URGENT: '#EF4444',
};

export const categoryColor: Record<string, string> = {
  Personal: '#128C7E',
  Work: '#075E54',
  Academic: '#2563EB',
  Health: '#22C55E',
  Finance: '#F59E0B',
  Shopping: '#EC4899',
  Meetings: '#8B5CF6',
  Development: '#0EA5E9',
  Others: '#74847E',
};
