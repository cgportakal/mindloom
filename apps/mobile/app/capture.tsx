import { useCallback, useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import CaptureScreen, {
  type WidgetCaptureIntent,
} from '../src/screens/capture-screen';
import {
  isDuplicateWidgetIntent,
  parseWidgetCaptureMode,
  type WidgetCaptureMode,
  type WidgetIntentStamp,
} from '../src/widgets/capture-intent';

export default function WidgetCaptureRoute() {
  const params = useLocalSearchParams<{ mode?: string | string[] }>();
  const [widgetIntent, setWidgetIntent] = useState<WidgetCaptureIntent | null>(null);
  const [focused, setFocused] = useState(true);
  const nextId = useRef(0);
  const lastQueuedRef = useRef<WidgetIntentStamp | null>(null);

  const queueWidgetIntent = useCallback((rawMode: string | string[] | null | undefined) => {
    const mode: WidgetCaptureMode | null = parseWidgetCaptureMode(rawMode);
    if (!mode) {
      return;
    }

    const now = Date.now();
    if (isDuplicateWidgetIntent(lastQueuedRef.current, mode, now)) {
      return;
    }
    lastQueuedRef.current = { mode, at: now };

    nextId.current += 1;
    setWidgetIntent({ mode, id: nextId.current });
  }, []);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    queueWidgetIntent(params.mode);
  }, [params.mode, queueWidgetIntent]);

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const parsed = Linking.parse(url);
      queueWidgetIntent(parsed.queryParams?.mode as string | string[] | undefined);
    });
    return () => {
      subscription.remove();
    };
  }, [queueWidgetIntent]);

  return <CaptureScreen widgetIntent={focused ? widgetIntent : null} />;
}
