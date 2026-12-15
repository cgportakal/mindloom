import { Box, Button, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { CaptureWidgetProps } from './capture-widget-props';

const CaptureWidget = (props: CaptureWidgetProps) => {
  'widget';

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background(props.backgroundColor),
        cornerRadius(20),
        paddingAll(12),
      ]}
    >
      <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Text
          color={props.textColor}
          maxLines={1}
          style={{ fontSize: 17, fontWeight: '700', textAlign: 'center' }}
        >
          {props.title}
        </Text>
        <Spacer modifiers={[height(8)]} />
        <Row
          horizontalArrangement="center"
          verticalAlignment="center"
          modifiers={[fillMaxWidth()]}
        >
          <Button
            colors={{ containerColor: props.accentColor, contentColor: '#FFFFFF' }}
            contentPadding={{ start: 14, top: 8, end: 14, bottom: 8 }}
            modifiers={[openURL(props.voiceUrl)]}
          >
            <Text style={{ fontSize: 14, fontWeight: '600' }}>{props.voiceLabel}</Text>
          </Button>
          <Spacer modifiers={[width(10)]} />
          <Button
            colors={{ containerColor: props.surfaceColor, contentColor: props.textColor }}
            contentPadding={{ start: 14, top: 8, end: 14, bottom: 8 }}
            modifiers={[openURL(props.textUrl)]}
          >
            <Text style={{ fontSize: 14, fontWeight: '600' }}>{props.textLabel}</Text>
          </Button>
        </Row>
        <Spacer modifiers={[height(6)]} />
        <Text
          color={props.mutedColor}
          maxLines={1}
          style={{ fontSize: 11, textAlign: 'center' }}
        >
          {props.hint}
        </Text>
      </Column>
    </Box>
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
