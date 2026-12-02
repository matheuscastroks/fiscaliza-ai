import { request } from '@/services/http';
import type { NotificationPreferences, NotificationPreferencesUpdate } from '@/shared/contracts';

// Escolhas de avisos da conta no município da sessão. O servidor é a autoridade:
// a tela só mostra o que ele devolveu.
export const notificationPreferencesApi = {
  get: () => request<NotificationPreferences>('/v1/notifications/preferences'),
  save: (payload: NotificationPreferencesUpdate) =>
    request<NotificationPreferences>('/v1/notifications/preferences', 'PUT', payload),
};
