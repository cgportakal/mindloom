import { useEffect } from 'react';
import { getMessages } from '@mindloom/shared';
import CaptureWidget from './capture-widget';
import { buildCaptureWidgetProps } from './capture-widget-props';

export default function CaptureWidgetBridge() {
  useEffect(() => {
    try {
      CaptureWidget.updateSnapshot(buildCaptureWidgetProps(getMessages('tr')));
    } catch {
      // Widget host is not available on every device/build; capture still works.
    }
  }, []);

  return null;
}
