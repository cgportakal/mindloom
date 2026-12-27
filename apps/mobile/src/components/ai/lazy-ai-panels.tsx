import { lazy, Suspense, type ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '@mindloom/ui-tokens';

const SocraticCoachPanelLazy = lazy(() =>
  import('./socratic-coach-panel').then((module) => ({ default: module.SocraticCoachPanel })),
);
const DocumentSynthesisPanelLazy = lazy(() =>
  import('./document-synthesis-panel').then((module) => ({ default: module.DocumentSynthesisPanel })),
);
const MarketResearchPanelLazy = lazy(() =>
  import('./market-research-panel').then((module) => ({ default: module.MarketResearchPanel })),
);
const AdvisoryBoardPanelLazy = lazy(() =>
  import('./advisory-board-panel').then((module) => ({ default: module.AdvisoryBoardPanel })),
);
const ActionPlanPanelLazy = lazy(() =>
  import('./action-plan-panel').then((module) => ({ default: module.ActionPlanPanel })),
);

type SocraticProps = ComponentProps<(typeof import('./socratic-coach-panel'))['SocraticCoachPanel']>;
type SynthesisProps = ComponentProps<(typeof import('./document-synthesis-panel'))['DocumentSynthesisPanel']>;
type MarketProps = ComponentProps<(typeof import('./market-research-panel'))['MarketResearchPanel']>;
type AdvisoryProps = ComponentProps<(typeof import('./advisory-board-panel'))['AdvisoryBoardPanel']>;
type ActionPlanProps = ComponentProps<(typeof import('./action-plan-panel'))['ActionPlanPanel']>;

function PanelFallback() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function LazySocraticCoachPanel(props: SocraticProps) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <SocraticCoachPanelLazy {...props} />
    </Suspense>
  );
}

export function LazyDocumentSynthesisPanel(props: SynthesisProps) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <DocumentSynthesisPanelLazy {...props} />
    </Suspense>
  );
}

export function LazyMarketResearchPanel(props: MarketProps) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <MarketResearchPanelLazy {...props} />
    </Suspense>
  );
}

export function LazyAdvisoryBoardPanel(props: AdvisoryProps) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <AdvisoryBoardPanelLazy {...props} />
    </Suspense>
  );
}

export function LazyActionPlanPanel(props: ActionPlanProps) {
  return (
    <Suspense fallback={<PanelFallback />}>
      <ActionPlanPanelLazy {...props} />
    </Suspense>
  );
}

const styles = StyleSheet.create({
  loading: {
    paddingVertical: 24,
    alignItems: 'center',
  },
});
