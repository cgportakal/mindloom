'use client';

import dynamic from 'next/dynamic';
import { useMemo, type ComponentProps } from 'react';
import { PanelSkeleton } from './panel-skeleton';

type AiEnrichPanelProps = ComponentProps<typeof import('./ai-enrich-panel').AiEnrichPanel>;
type SocraticCoachPanelProps = ComponentProps<
  typeof import('./socratic-coach-panel').SocraticCoachPanel
>;
type DocumentSynthesisPanelProps = ComponentProps<
  typeof import('./document-synthesis-panel').DocumentSynthesisPanel
>;
type MarketResearchPanelProps = ComponentProps<
  typeof import('./market-research-panel').MarketResearchPanel
>;
type AdvisoryBoardPanelProps = ComponentProps<
  typeof import('./advisory-board-panel').AdvisoryBoardPanel
>;
type ActionPlanPanelProps = ComponentProps<typeof import('./action-plan-panel').ActionPlanPanel>;

export function LazyAiEnrichPanel(props: AiEnrichPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(() => import('./ai-enrich-panel').then((module) => module.AiEnrichPanel), {
        ssr: false,
        loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
      }),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}

export function LazySocraticCoachPanel(props: SocraticCoachPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(
        () => import('./socratic-coach-panel').then((module) => module.SocraticCoachPanel),
        {
          ssr: false,
          loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
        },
      ),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}

export function LazyDocumentSynthesisPanel(props: DocumentSynthesisPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(
        () =>
          import('./document-synthesis-panel').then(
            (module) => module.DocumentSynthesisPanel,
          ),
        {
          ssr: false,
          loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
        },
      ),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}

export function LazyMarketResearchPanel(props: MarketResearchPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(
        () => import('./market-research-panel').then((module) => module.MarketResearchPanel),
        {
          ssr: false,
          loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
        },
      ),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}

export function LazyAdvisoryBoardPanel(props: AdvisoryBoardPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(() => import('./advisory-board-panel').then((module) => module.AdvisoryBoardPanel), {
        ssr: false,
        loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
      }),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}

export function LazyActionPlanPanel(props: ActionPlanPanelProps) {
  const Component = useMemo(
    () =>
      dynamic(() => import('./action-plan-panel').then((module) => module.ActionPlanPanel), {
        ssr: false,
        loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
      }),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}
