import type { Messages } from '@mindloom/shared';

export type AppDestination = '/' | '/ideas' | '/vault';

export function appDestinationLabel(destination: AppDestination, messages: Messages): string {
  if (destination === '/ideas') {
    return messages.mobileIdeasTitle;
  }
  if (destination === '/vault') {
    return messages.mobileVaultTitle;
  }
  return messages.mobileCaptureLink;
}
