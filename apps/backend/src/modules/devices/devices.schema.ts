import { z } from 'zod';

export const RegisterDeviceSchema = z.object({
  pushToken: z.string().nullable().optional(),
  platform: z.enum(['ANDROID', 'IOS']).default('ANDROID'),
  deviceName: z.string().max(100).nullable().optional(),
  exactAlarmPermissionGranted: z.boolean().default(false),
  notificationPermissionGranted: z.boolean().default(false),
});
export type RegisterDeviceDto = z.infer<typeof RegisterDeviceSchema>;

export const UpdateDeviceSchema = RegisterDeviceSchema.partial();
export type UpdateDeviceDto = z.infer<typeof UpdateDeviceSchema>;
