import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { getSupabaseClient } from '../lib/supabase';
import { isExpoGoClient } from '../lib/runtime';
import { registerPushToken } from './push-token-registration';
import {
  planReminderNotifications,
  staleReminderIdentifiers,
  type ReminderNoticeRow,
} from './reminder-plan';

const CHANNEL_ID = 'reminders';
const SYNC_THROTTLE_MS = 60_000;
const messages = getMessages('tr');
// Expo Go's Android notification proxy cannot create custom channels; the
// default channel is used there and in development builds.
const isExpoGo = isExpoGoClient();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface ReminderRow {
  id: string;
  node_id: string;
  remind_at: string;
  status: string;
}

interface NodeTitle {
  id: string;
  title: string;
}

async function ensurePermissions(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

async function syncReminderNotifications(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  if (!(await ensurePermissions())) {
    return;
  }

  if (Platform.OS === 'android' && !isExpoGo) {
    // Android channels fall back to the system notification sound when no
    // custom sound is provided; passing the literal 'default' makes
    // expo-notifications look for a raw resource named "default" and log an
    // error because it does not exist.
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: messages.mobileReminderChannelName,
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const supabase = getSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    return;
  }

  const { data, error } = await supabase
    .from('reminders')
    .select('id, node_id, remind_at, status')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .gt('remind_at', new Date().toISOString())
    .order('remind_at', { ascending: true })
    .limit(50);

  if (error) {
    return;
  }

  const rows = (data ?? []) as ReminderRow[];
  const nodeIds = [...new Set(rows.map((row) => row.node_id))];

  let titles = new Map<string, string>();
  if (nodeIds.length > 0) {
    const { data: nodes } = await supabase
      .from('mind_nodes')
      .select('id, title')
      .in('id', nodeIds);
    titles = new Map(((nodes ?? []) as NodeTitle[]).map((node) => [node.id, node.title]));
  }

  const notices: ReminderNoticeRow[] = rows.map((row) => ({
    id: row.id,
    nodeId: row.node_id,
    title: titles.get(row.node_id)?.trim() || 'MindLoom',
    remindAt: row.remind_at,
  }));

  const planned = planReminderNotifications(notices, new Date());
  const existing = await Notifications.getAllScheduledNotificationsAsync();

  for (const identifier of staleReminderIdentifiers(
    existing.map((item) => item.identifier),
    planned,
  )) {
    await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  }

  for (const item of planned) {
    await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => undefined);
    await Notifications.scheduleNotificationAsync({
      identifier: item.identifier,
      content: {
        title: item.title,
        body: messages.mobileReminderNotificationBody,
        sound: 'default',
        data: { nodeId: item.nodeId },
      },
      trigger: isExpoGo
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.date,
          }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.date,
            channelId: CHANNEL_ID,
          },
    }).catch((error) => {
      console.warn('[reminders] schedule failed', error);
    });
  }

  console.log('[reminders] scheduled', planned.length);
}

export function ReminderNotificationsBridge() {
  const lastSync = useRef(0);

  useEffect(() => {
    const run = () => {
      const now = Date.now();
      if (now - lastSync.current < SYNC_THROTTLE_MS) {
        return;
      }
      lastSync.current = now;
      void syncReminderNotifications().catch((error) => {
        console.warn('[reminders] sync failed', error);
      });
      void registerPushToken()
        .then((status) => console.log('[push] registration', status))
        .catch((error) => console.warn('[push] registration failed', error));
    };

    run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        run();
      }
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const nodeId = response.notification.request.content.data?.nodeId;
        if (typeof nodeId === 'string') {
          router.push(`/ideas/${nodeId}`);
        }
      },
    );

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return null;
}
