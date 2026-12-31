import { z } from 'zod';

export const UpdatePreferenceSchema = z.object({
  defaultReminderMinutes: z.array(z.number().int().nonnegative()).max(10).optional(),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  notificationsEnabled: z.boolean().optional(),
  overdueRemindersEnabled: z.boolean().optional(),
  overdueReminderIntervalMinutes: z.number().int().positive().optional(),
  exactAlarmsEnabled: z.boolean().optional(),
  theme: z.enum(['system', 'light', 'dark']).optional(),
  weekStartsOn: z.number().int().min(0).max(6).optional(),
  assistantName: z.string().min(1).max(30).optional(),
});
export type UpdatePreferenceDto = z.infer<typeof UpdatePreferenceSchema>;

export const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  timezone: z.string().min(1).optional(),
});
export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;
