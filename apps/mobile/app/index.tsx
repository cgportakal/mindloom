import { Text, View } from 'react-native';
import { colors } from '@mindloom/ui-tokens';

export default function CaptureScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>MindLoom</Text>
      <Text style={{ color: colors.mutedText, marginTop: 8 }}>Mobile capture shell</Text>
    </View>
  );
}
