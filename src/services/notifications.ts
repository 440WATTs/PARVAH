/**
 * Notification seam. In-app notifications are real records shown in each
 * workspace's bell. External channels (SMS, push, automated calls) are NOT
 * connected in the current build, and the UI says so instead of pretending.
 */
export type ExternalChannel = 'sms' | 'push' | 'voice_call';

export interface NotificationService {
  /** Which external channels can actually deliver right now */
  availableChannels(): ExternalChannel[];
}

export const notificationService: NotificationService = {
  availableChannels: () => [],
};
