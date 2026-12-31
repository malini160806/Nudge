import { api } from './client';

export interface RegisterDevicePayload {
  pushToken?: string | null;
  platform: 'ANDROID' | 'IOS';
  deviceName?: string | null;
  exactAlarmPermissionGranted: boolean;
  notificationPermissionGranted: boolean;
}

export const devicesApi = {
  register: (payload: RegisterDevicePayload) => api.post<{ id: string }>('/devices', payload),
  update: (id: string, payload: Partial<RegisterDevicePayload>) => api.patch<{ id: string }>(`/devices/${id}`, payload),
};
