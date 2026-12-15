import { HStack, Link, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { CaptureWidgetProps } from './capture-widget-props';

const CaptureWidget = (props: CaptureWidgetProps) => {
  'widget';

  return (
    <VStack
      spacing={6}
      alignment="center"
      modifiers={[
        containerBackground(props.backgroundColor, 'widget'),
        padding({ all: 12 }),
      ]}
    >
      <Text
        modifiers={[
          font({ size: 15, weight: 'bold' }),
          foregroundStyle(props.textColor),
        ]}
      >
        {props.title}
      </Text>
      <HStack spacing={8} alignment="center">
        <Link
          label={props.voiceLabel}
          destination={props.voiceUrl}
          modifiers={[
            font({ size: 13, weight: 'semibold' }),
            foregroundStyle('#FFFFFF'),
            background(props.accentColor),
            cornerRadius(10),
            padding({ top: 8, bottom: 8, leading: 12, trailing: 12 }),
          ]}
        />
        <Link
          label={props.textLabel}
          destination={props.textUrl}
          modifiers={[
            font({ size: 13, weight: 'semibold' }),
            foregroundStyle(props.textColor),
            background(props.surfaceColor),
            cornerRadius(10),
            padding({ top: 8, bottom: 8, leading: 12, trailing: 12 }),
          ]}
        />
      </HStack>
      <Text
        modifiers={[
          font({ size: 11 }),
          foregroundStyle(props.mutedColor),
        ]}
      >
        {props.hint}
      </Text>
    </VStack>
  );
};

export default createWidget<CaptureWidgetProps>('MindLoomCaptureWidget', CaptureWidget, {
  title: 'MindLoom',
  voiceLabel: 'Sesli Not',
  textLabel: 'Hızlı Metin',
  hint: 'Tek dokunuşla yakala',
  voiceUrl: 'mindloom://capture?mode=voice',
  textUrl: 'mindloom://capture?mode=text',
  backgroundColor: '#0B1020',
  surfaceColor: '#121A2E',
  accentColor: '#7C5CFF',
  textColor: '#E8ECFF',
  mutedColor: '#AAB4D4',
});
