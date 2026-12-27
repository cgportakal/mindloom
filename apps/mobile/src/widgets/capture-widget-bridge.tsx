import { useEffect } from 'react';
import { useMessages } from '../i18n/locale-context';
import CaptureWidget from './capture-widget';
import { buildCaptureWidgetProps } from './capture-widget-props';

export default function CaptureWidgetBridge() {
  const messages = useMessages();

  useEffect(() => {
    try {
      CaptureWidget.updateSnapshot(buildCaptureWidgetProps(messages));
    } catch {
      // Widget host is not available on every device/build; capture still works.
    }
  }, [messages]);

  return null;
}
