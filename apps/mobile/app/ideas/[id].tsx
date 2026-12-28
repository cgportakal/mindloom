import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { CollapsibleAiPanel } from '../../src/components/ai/collapsible-ai-panel';
import {
  LazyActionPlanPanel,
  LazyAdvisoryBoardPanel,
  LazyDocumentSynthesisPanel,
  LazyMarketResearchPanel,
  LazySocraticCoachPanel,
} from '../../src/components/ai/lazy-ai-panels';
import { MobileAttachmentView } from '../../src/components/mobile-attachment';
import { MobileLogin } from '../../src/components/mobile-login';
import { MobileVaultUnlock } from '../../src/components/mobile-vault-unlock';
import { useLocale, useMessages } from '../../src/i18n/locale-context';
import { formatMobileDateTime } from '../../src/lib/locale';
import {
  addTimelineRevision,
  deleteIdea,
  getHeadVersionId,
  getIdea,
  getIdeaAccess,
  ideaDisplayTitle,
  listIdeaAttachments,
  listTimeline,
  listTimelineRevisions,
  listVersions,
  MAX_MOBILE_IDEA_CONTENT_LENGTH,
  MAX_MOBILE_IDEA_TITLE_LENGTH,
  rollbackVersion,
  updateIdeaDocument,
  type MobileIdeaDetail,
  type MobileTimelineEntry,
  type MobileTimelineRevision,
  type MobileVersionRow,
} from '../../src/db/ideas';
import {
  groupMobileAttachments,
  type MobileAttachment,
} from '../../src/media/attachments';
import { useSession } from '../../src/hooks/use-session';
import {
  createLatestWinsGuard,
  refreshTargetsForPanel,
  shouldApplyLoadedDocument,
  type IdeaDetailPanel,
} from '../../src/lib/idea-detail-sync';
import { getSupabaseClient } from '../../src/lib/supabase';
import { isVaultUnlocked, lockVault } from '../../src/vault/vault-access';
import { hasVaultPin, setIdeaVaultFlag } from '../../src/vault/vault-api';
import { authorKindLabel, versionLabel } from '../../src/versioning/labels';

function entryTypeLabel(entryType: string, messages: Messages): string {
  switch (entryType) {
    case 'voice_memo':
      return messages.entryVoiceMemo;
    case 'image_capture':
      return messages.entryImageCapture;
    case 'video_capture':
      return messages.entryVideo;
    case 'document_capture':
      return messages.entryDocument;
    case 'web_clip':
      return messages.entryWebClip;
    case 'ai_insight':
      return messages.entryAiInsight;
    case 'socratic_qa':
      return messages.entrySocraticQa;
    case 'stage_change':
      return messages.entryStageChange;
    case 'version_snapshot':
      return messages.entryVersionSnapshot;
    case 'branch_fork':
      return messages.entryBranchFork;
    case 'branch_merge':
      return messages.entryBranchMerge;
    default:
      return messages.entryTextNote;
  }
}

function errorMessage(error: unknown, messages: Messages): string {
  const code = error instanceof Error ? error.message : '';
  if (code === 'EMPTY_CONTENT') {
    return messages.mobileDocumentEmpty;
  }
  if (code === 'CONTENT_TOO_LONG') {
    return messages.mobileDocumentTooLong;
  }
  if (code === 'TITLE_TOO_LONG') {
    return messages.mobileTitleTooLong;
  }
  return messages.mobileDocumentSaveFailed;
}

export default function IdeaDetailScreen() {
  const messages = useMessages();
  const locale = useLocale();
  const { session, loading } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const ideaId = typeof params.id === 'string' ? params.id : null;

  const [idea, setIdea] = useState<MobileIdeaDetail | null>(null);
  const [versions, setVersions] = useState<MobileVersionRow[]>([]);
  const [timeline, setTimeline] = useState<MobileTimelineEntry[]>([]);
  const [revisions, setRevisions] = useState<MobileTimelineRevision[]>([]);
  const [attachments, setAttachments] = useState<MobileAttachment[]>([]);
  const [headVersionId, setHeadVersionId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [revisionText, setRevisionText] = useState('');
  const [savingRevision, setSavingRevision] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [vaultLocked, setVaultLocked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [expandedPanels, setExpandedPanels] = useState<Record<string, boolean>>({});
  const editingRef = useRef(false);
  const dirtyRef = useRef(false);
  const loadGuardRef = useRef(createLatestWinsGuard());

  const clearLoadedIdea = useCallback((message: string | null) => {
    editingRef.current = false;
    dirtyRef.current = false;
    setEditing(false);
    setIdea(null);
    setVersions([]);
    setHeadVersionId(null);
    setTimeline([]);
    setRevisions([]);
    setAttachments([]);
    setTitle('');
    setContent('');
    if (message !== null) {
      setError(message);
    }
  }, []);

  const load = useCallback(async () => {
    if (!session || !ideaId) {
      return;
    }

    const token = loadGuardRef.current.begin();
    setBusy(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();
      const access = await getIdeaAccess(supabase, ideaId);
      if (!loadGuardRef.current.isLatest(token)) {
        return;
      }

      if (!access) {
        clearLoadedIdea(messages.mobileIdeasLoadFailed);
        return;
      }

      if (access.is_vault && !isVaultUnlocked(session.user.id)) {
        const pin = await hasVaultPin(supabase);
        if (!loadGuardRef.current.isLatest(token)) {
          return;
        }
        setVaultLocked(true);
        setHasPin(pin);
        clearLoadedIdea(null);
        return;
      }

      const nextIdea = await getIdea(supabase, ideaId);
      if (!loadGuardRef.current.isLatest(token)) {
        return;
      }

      if (!nextIdea) {
        clearLoadedIdea(messages.mobileIdeasLoadFailed);
        return;
      }

      const [nextVersions, nextHead, nextTimeline, nextRevisions, nextAttachments] =
        await Promise.all([
          listVersions(supabase, nextIdea.id),
          getHeadVersionId(supabase, nextIdea.active_branch_id),
          listTimeline(supabase, nextIdea.id),
          listTimelineRevisions(supabase, nextIdea.id),
          listIdeaAttachments(supabase, nextIdea.id, messages.attachmentFallbackName),
        ]);
      if (!loadGuardRef.current.isLatest(token)) {
        return;
      }

      setVaultLocked(false);
      setIdea(nextIdea);
      if (shouldApplyLoadedDocument({ editing: editingRef.current, dirty: dirtyRef.current })) {
        setTitle(nextIdea.title);
        setContent(nextIdea.current_content_md);
      }
      setVersions(nextVersions);
      setHeadVersionId(nextHead);
      setTimeline(nextTimeline);
      setRevisions(nextRevisions);
      setAttachments(nextAttachments);
    } catch {
      if (loadGuardRef.current.isLatest(token)) {
        setError(messages.mobileIdeasLoadFailed);
      }
    } finally {
      if (loadGuardRef.current.isLatest(token)) {
        setBusy(false);
      }
    }
  }, [clearLoadedIdea, ideaId, messages, session]);

  const refreshAfterPanelChange = useCallback(
    async (panel: IdeaDetailPanel) => {
      if (!session || !ideaId) {
        return;
      }

      const targets = refreshTargetsForPanel(panel);
      const token = loadGuardRef.current.begin();
      setError(null);
      setBusy(false);

      try {
        const supabase = getSupabaseClient();
        const nextIdea = await getIdea(supabase, ideaId);
        if (!loadGuardRef.current.isLatest(token)) {
          return;
        }

        if (!nextIdea) {
          clearLoadedIdea(messages.mobileIdeasLoadFailed);
          return;
        }

        if (nextIdea.is_vault && !isVaultUnlocked(session.user.id)) {
          const pin = await hasVaultPin(supabase);
          if (!loadGuardRef.current.isLatest(token)) {
            return;
          }
          setVaultLocked(true);
          setHasPin(pin);
          clearLoadedIdea(null);
          return;
        }

        const [nextVersions, nextHead, nextTimeline] = await Promise.all([
          targets.includes('versions') ? listVersions(supabase, nextIdea.id) : Promise.resolve(null),
          targets.includes('versions')
            ? getHeadVersionId(supabase, nextIdea.active_branch_id)
            : Promise.resolve(null),
          targets.includes('timeline') ? listTimeline(supabase, nextIdea.id) : Promise.resolve(null),
        ]);
        if (!loadGuardRef.current.isLatest(token)) {
          return;
        }

        setVaultLocked(false);
        setIdea(nextIdea);
        if (shouldApplyLoadedDocument({ editing: editingRef.current, dirty: dirtyRef.current })) {
          setTitle(nextIdea.title);
          setContent(nextIdea.current_content_md);
        }
        if (nextVersions !== null) {
          setVersions(nextVersions);
        }
        if (targets.includes('versions')) {
          setHeadVersionId(nextHead);
        }
        if (nextTimeline !== null) {
          setTimeline(nextTimeline);
        }
      } catch {
        if (loadGuardRef.current.isLatest(token)) {
          setError(messages.mobileIdeasLoadFailed);
        }
      }
    },
    [clearLoadedIdea, ideaId, messages, session],
  );

  useEffect(() => {
    void load();
    return () => {
      loadGuardRef.current.invalidate();
    };
  }, [load]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        lockVault();
        if (idea?.is_vault) {
          loadGuardRef.current.invalidate();
          setBusy(false);
          clearLoadedIdea(null);
          setHasPin(true);
          setVaultLocked(true);
        }
      }
    });
    return () => subscription.remove();
  }, [clearLoadedIdea, idea?.is_vault]);

  function startEditing() {
    dirtyRef.current = false;
    editingRef.current = true;
    setEditing(true);
  }

  function changeTitle(value: string) {
    dirtyRef.current = true;
    setTitle(value);
  }

  function changeContent(value: string) {
    dirtyRef.current = true;
    setContent(value);
  }

  function cancelEditing() {
    editingRef.current = false;
    dirtyRef.current = false;
    setEditing(false);
    setTitle(idea?.title ?? '');
    setContent(idea?.current_content_md ?? '');
    setError(null);
  }

  async function toggleVault() {
    if (!idea || vaultBusy) {
      return;
    }

    setVaultBusy(true);
    setError(null);
    setFeedback(null);

    try {
      await setIdeaVaultFlag(getSupabaseClient(), idea.id, !idea.is_vault);
      await load();
    } catch (toggleError) {
      const code = toggleError instanceof Error ? toggleError.message : '';
      setError(
        code === 'VAULT_PIN_REQUIRED'
          ? messages.mobileVaultPinRequired
          : messages.mobileVaultMoveFailed,
      );
    } finally {
      setVaultBusy(false);
    }
  }

  async function saveDocument() {
    if (!idea || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      await updateIdeaDocument(getSupabaseClient(), idea.id, title, content);
      editingRef.current = false;
      dirtyRef.current = false;
      setEditing(false);
      setFeedback(messages.mobileDocumentSaved);
      await load();
    } catch (saveError) {
      setError(errorMessage(saveError, messages));
    } finally {
      setSaving(false);
    }
  }

  function togglePanel(panel: string) {
    setExpandedPanels((current) => ({ ...current, [panel]: !current[panel] }));
  }

  async function saveRevision(entry: MobileTimelineEntry) {
    if (!idea || !session || savingRevision) {
      return;
    }

    if (!revisionText.trim()) {
      setError(messages.mobileRevisionEmpty);
      return;
    }

    setSavingRevision(true);
    setError(null);
    setFeedback(null);

    try {
      await addTimelineRevision(getSupabaseClient(), {
        workspaceId: idea.workspace_id,
        nodeId: idea.id,
        timelineEntryId: entry.id,
        userId: session.user.id,
        correctedText: revisionText,
      });
      setEditingEntryId(null);
      setRevisionText('');
      setFeedback(messages.mobileRevisionSaved);
      await load();
    } catch {
      setError(messages.mobileRevisionFailed);
    } finally {
      setSavingRevision(false);
    }
  }

  async function restore(versionId: string) {
    if (restoringId) {
      return;
    }

    setRestoringId(versionId);
    setFeedback(null);
    setError(null);

    try {
      await rollbackVersion(getSupabaseClient(), versionId);
      setFeedback(messages.mobileVersionRestored);
      await load();
    } catch {
      setError(messages.mobileVersionRestoreFailed);
    } finally {
      setRestoringId(null);
    }
  }

  async function removeIdea() {
    if (!idea || deleting) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await deleteIdea(getSupabaseClient(), idea.id);
      router.replace('/ideas');
    } catch {
      setError(messages.mobileDeleteFailed);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <MobileLogin messages={messages} />;
  }

  if (vaultLocked) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topbar}>
          <Pressable onPress={() => router.push('/ideas')}>
            <Text style={styles.link}>{messages.mobileBack}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/vault')}>
            <Text style={styles.link}>{messages.mobileVaultTitle}</Text>
          </Pressable>
        </View>
        <Text style={styles.title}>{messages.mobileVaultLockedTitle}</Text>
        {busy ? <ActivityIndicator color={colors.primary} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <MobileVaultUnlock
          supabase={getSupabaseClient()}
          userId={session.user.id}
          hasPin={hasPin}
          messages={messages}
          onUnlocked={() => void load()}
        />
      </ScrollView>
    );
  }

  const latestRevisionByEntry = useMemo(() => {
    const map = new Map<string, string>();
    for (const revision of revisions) {
      if (!map.has(revision.timeline_entry_id)) {
        map.set(revision.timeline_entry_id, revision.corrected_text);
      }
    }
    return map;
  }, [revisions]);
  const attachmentGroups = useMemo(() => groupMobileAttachments(attachments), [attachments]);

  return (
    <FlatList
      data={idea ? timeline : []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={busy}
          onRefresh={() => void load()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      ListHeaderComponent={
        <View style={styles.listBlock}>
      <View style={styles.topbar}>
        <View style={styles.topbarLinks}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileBack}
            hitSlop={8}
            onPress={() => router.push('/ideas')}
          >
            <Text style={styles.link}>{messages.mobileBack}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileCaptureLink}
            hitSlop={8}
            onPress={() => router.push('/')}
          >
            <Text style={styles.link}>{messages.mobileCaptureLink}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileVaultTitle}
            hitSlop={8}
            onPress={() => router.push('/vault')}
          >
            <Text style={styles.link}>{messages.mobileVaultTitle}</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.title}>
        {idea ? ideaDisplayTitle(idea, messages.untitledIdea) : messages.mobileVersionsTitle}
      </Text>

      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {feedback ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">
          {feedback}
        </Text>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      {idea ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: vaultBusy }}
          accessibilityLabel={
            idea.is_vault ? messages.mobileVaultRemoveFromVault : messages.mobileVaultMoveToVault
          }
          hitSlop={8}
          onPress={() => void toggleVault()}
          disabled={vaultBusy}
        >
          <Text style={styles.link}>
            {idea.is_vault ? messages.mobileVaultRemoveFromVault : messages.mobileVaultMoveToVault}
          </Text>
        </Pressable>
      ) : null}

      {idea ? (
        <View style={styles.documentCard}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>{messages.mobileIdeaDocumentTitle}</Text>
            {!editing ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={messages.mobileEdit}
                hitSlop={8}
                onPress={startEditing}
              >
                <Text style={styles.link}>{messages.mobileEdit}</Text>
              </Pressable>
            ) : null}
          </View>

          {editing ? (
            <View style={styles.editor}>
              <Text style={styles.fieldLabel}>{messages.mobileIdeaTitleLabel}</Text>
              <TextInput
                style={styles.input}
                value={title}
                maxLength={MAX_MOBILE_IDEA_TITLE_LENGTH}
                placeholder={messages.mobileIdeaTitlePlaceholder}
                placeholderTextColor={colors.mutedText}
                accessibilityLabel={messages.mobileIdeaTitleLabel}
                onChangeText={changeTitle}
              />
              <Text style={styles.fieldLabel}>{messages.mobileIdeaContentLabel}</Text>
              <TextInput
                style={styles.contentInput}
                value={content}
                multiline
                maxLength={MAX_MOBILE_IDEA_CONTENT_LENGTH}
                placeholder={messages.mobileIdeaContentPlaceholder}
                placeholderTextColor={colors.mutedText}
                accessibilityLabel={messages.mobileIdeaContentLabel}
                onChangeText={changeContent}
              />
              <View style={styles.editActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={messages.mobileCancel}
                  accessibilityState={{ disabled: saving }}
                  hitSlop={8}
                  onPress={cancelEditing}
                  disabled={saving}
                >
                  <Text style={styles.link}>{messages.mobileCancel}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={saving ? messages.mobileSaving : messages.mobileDocumentSave}
                  accessibilityState={{ disabled: saving, busy: saving }}
                  style={[styles.primaryButton, saving && styles.buttonDisabled]}
                  onPress={() => void saveDocument()}
                  disabled={saving}
                >
                  <Text style={styles.primaryButtonText}>
                    {saving ? messages.mobileSaving : messages.mobileDocumentSave}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Text style={styles.documentBody}>
              {content.trim() || messages.mobileDocumentEmptyHint}
            </Text>
          )}
        </View>
      ) : null}

      {idea ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{messages.mobileAiPanelsTitle}</Text>
          <CollapsibleAiPanel
            title={messages.socraticCoachTitle}
            expanded={Boolean(expandedPanels.socratic)}
            onToggle={() => togglePanel('socratic')}
            openLabel={messages.mobilePanelOpen}
            closeLabel={messages.mobilePanelClose}
          >
            <LazySocraticCoachPanel
              ideaId={idea.id}
              locale={locale}
              allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
              isVault={idea.is_vault}
              messages={messages}
              onChanged={() => void refreshAfterPanelChange('socratic')}
            />
          </CollapsibleAiPanel>
          <CollapsibleAiPanel
            title={messages.synthesisPanelTitle}
            expanded={Boolean(expandedPanels.synthesis)}
            onToggle={() => togglePanel('synthesis')}
            openLabel={messages.mobilePanelOpen}
            closeLabel={messages.mobilePanelClose}
          >
            <LazyDocumentSynthesisPanel
              ideaId={idea.id}
              locale={locale}
              allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
              isVault={idea.is_vault}
              messages={messages}
              onChanged={() => void refreshAfterPanelChange('synthesis')}
            />
          </CollapsibleAiPanel>
          <CollapsibleAiPanel
            title={messages.researchReportTitle}
            expanded={Boolean(expandedPanels.market)}
            onToggle={() => togglePanel('market')}
            openLabel={messages.mobilePanelOpen}
            closeLabel={messages.mobilePanelClose}
          >
            <LazyMarketResearchPanel
              ideaId={idea.id}
              locale={locale}
              allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
              isVault={idea.is_vault}
              messages={messages}
            />
          </CollapsibleAiPanel>
          <CollapsibleAiPanel
            title={messages.advisoryPanelTitle}
            expanded={Boolean(expandedPanels.advisory)}
            onToggle={() => togglePanel('advisory')}
            openLabel={messages.mobilePanelOpen}
            closeLabel={messages.mobilePanelClose}
          >
            <LazyAdvisoryBoardPanel
              ideaId={idea.id}
              locale={locale}
              allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
              isVault={idea.is_vault}
              messages={messages}
              onChanged={() => void refreshAfterPanelChange('advisoryPivot')}
            />
          </CollapsibleAiPanel>
          <CollapsibleAiPanel
            title={messages.actionPlanPanelTitle}
            expanded={Boolean(expandedPanels.actionPlan)}
            onToggle={() => togglePanel('actionPlan')}
            openLabel={messages.mobilePanelOpen}
            closeLabel={messages.mobilePanelClose}
          >
            <LazyActionPlanPanel
              ideaId={idea.id}
              locale={locale}
              allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
              isVault={idea.is_vault}
              messages={messages}
              onChanged={() => void refreshAfterPanelChange('actionPlan')}
            />
          </CollapsibleAiPanel>
        </View>
      ) : null}

      {idea ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{messages.mobileTimelineTitle}</Text>
          {!busy && timeline.length === 0 ? (
            <Text style={styles.muted}>{messages.mobileTimelineEmpty}</Text>
          ) : null}
        </View>
      ) : null}
        </View>
      }
      renderItem={({ item: entry }) => {
        const revision = latestRevisionByEntry.get(entry.id);
        const sourceText =
          revision ??
          entry.transcript_text ??
          entry.ocr_text ??
          entry.extracted_text ??
          '';
        const sourceLabel = revision
          ? messages.mobileRevisionLabel
          : entry.transcript_text
            ? messages.mobileTranscriptLabel
            : entry.ocr_text
              ? messages.mobileOcrLabel
              : messages.mobileExtractedLabel;
        const editingThis = editingEntryId === entry.id;

        return (
          <View style={styles.timelineCard}>
                <View style={styles.versionMeta}>
                  <Text style={styles.timelineType}>
                    {entryTypeLabel(entry.entry_type, messages)}
                  </Text>
                  <Text style={styles.muted}>
                    {formatMobileDateTime(entry.created_at, locale)}
                  </Text>
                </View>
                {(attachmentGroups.byEntry.get(entry.id) ?? []).length > 0 ? (
                  <View style={styles.attachmentList}>
                    {(attachmentGroups.byEntry.get(entry.id) ?? []).map((attachment) => (
                      <MobileAttachmentView
                        key={attachment.id}
                        attachment={attachment}
                        messages={messages}
                      />
                    ))}
                  </View>
                ) : null}
                {entry.entry_type === 'socratic_qa' && entry.structured_payload?.question ? (
                  <View style={styles.timelineTextBlock}>
                    <Text style={styles.fieldLabel}>{messages.socraticQuestionMeta}</Text>
                    <Text style={styles.timelineBody}>
                      {entry.structured_payload.question}
                    </Text>
                  </View>
                ) : null}
                {entry.body_md.trim() ? (
                  <Text style={styles.timelineBody}>{entry.body_md}</Text>
                ) : null}
                {sourceText ? (
                  <View style={styles.timelineTextBlock}>
                    <Text style={styles.fieldLabel}>{sourceLabel}</Text>
                    {editingThis ? (
                      <>
                        <TextInput
                          style={styles.revisionInput}
                          value={revisionText}
                          multiline
                          onChangeText={setRevisionText}
                        />
                        <View style={styles.editActions}>
                          <Pressable
                            onPress={() => {
                              setEditingEntryId(null);
                              setRevisionText('');
                            }}
                            disabled={savingRevision}
                          >
                            <Text style={styles.link}>{messages.mobileCancel}</Text>
                          </Pressable>
                          <Pressable
                            style={[styles.primaryButton, savingRevision && styles.buttonDisabled]}
                            onPress={() => void saveRevision(entry)}
                            disabled={savingRevision}
                          >
                            <Text style={styles.primaryButtonText}>
                              {savingRevision ? messages.mobileSaving : messages.mobileRevisionSave}
                            </Text>
                          </Pressable>
                        </View>
                      </>
                    ) : (
                      <>
                        <Text style={styles.timelineBody}>{sourceText}</Text>
                        <Pressable
                          onPress={() => {
                            setEditingEntryId(entry.id);
                            setRevisionText(sourceText);
                            setError(null);
                            setFeedback(null);
                          }}
                        >
                          <Text style={styles.link}>{messages.mobileEdit}</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                ) : null}
          </View>
        );
      }}
      ListFooterComponent={
        <View style={styles.listBlock}>
      {idea && attachmentGroups.unlinked.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{messages.attachmentsTitle}</Text>
          <View style={styles.attachmentList}>
            {attachmentGroups.unlinked.map((attachment) => (
              <MobileAttachmentView
                key={attachment.id}
                attachment={attachment}
                messages={messages}
              />
            ))}
          </View>
        </View>
      ) : null}

      {idea ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{messages.mobileVersionsTitle}</Text>
          {!busy && versions.length === 0 && !error ? (
            <Text style={styles.muted}>{messages.mobileNoVersions}</Text>
          ) : null}

          {versions.map((version) => {
            const isHead = version.id === headVersionId;
            const restoring = restoringId === version.id;

            return (
              <View style={styles.card} key={version.id}>
                <View style={styles.versionMeta}>
                  <Text style={styles.versionLabel}>{versionLabel(version.version_number)}</Text>
                  <Text style={styles.muted}>{authorKindLabel(version.author_kind, messages)}</Text>
                  {isHead ? (
                    <Text style={styles.currentBadge}>{messages.mobileVersionCurrent}</Text>
                  ) : null}
                </View>

                <Text style={styles.versionSummary}>
                  {version.change_summary?.trim() || messages.versionSummaryFallback}
                </Text>
                <Text style={styles.muted}>
                  {formatMobileDateTime(version.created_at, locale)}
                </Text>

                {isHead ? null : (
                  <Pressable
                    style={[styles.restoreButton, restoring && styles.buttonDisabled]}
                    onPress={() => void restore(version.id)}
                    disabled={restoringId !== null}
                  >
                    <Text style={styles.restoreText}>
                      {restoring ? messages.versionRestoring : messages.mobileVersionRestore}
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      ) : null}

      {idea ? (
        <View style={styles.dangerZone}>
          {confirmDelete ? (
            <View style={styles.editor}>
              <Text style={styles.error}>{messages.mobileDeleteConfirm}</Text>
              <View style={styles.editActions}>
                <Pressable onPress={() => setConfirmDelete(false)} disabled={deleting}>
                  <Text style={styles.link}>{messages.mobileCancel}</Text>
                </Pressable>
                <Pressable
                  style={[styles.deleteButton, deleting && styles.buttonDisabled]}
                  onPress={() => void removeIdea()}
                  disabled={deleting}
                >
                  <Text style={styles.deleteText}>
                    {deleting ? messages.mobileDeleting : messages.mobileDeleteConfirmYes}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable onPress={() => setConfirmDelete(true)}>
              <Text style={styles.deleteText}>{messages.mobileDeleteIdea}</Text>
            </Pressable>
          )}
        </View>
      ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: 64,
    paddingBottom: 160,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  listBlock: {
    gap: spacing.md,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topbarLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  success: {
    color: colors.success,
    fontSize: 13,
  },
  documentCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  documentBody: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  editor: {
    gap: spacing.sm,
  },
  fieldLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.sm,
    color: colors.text,
    backgroundColor: colors.background,
  },
  contentInput: {
    minHeight: 160,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.sm,
    color: colors.text,
    backgroundColor: colors.background,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  primaryButtonText: {
    color: colors.primaryText,
    fontWeight: '700',
    fontSize: 13,
  },
  timelineCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: 6,
  },
  timelineType: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  timelineBody: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 20,
  },
  timelineTextBlock: {
    gap: 2,
  },
  attachmentList: {
    gap: spacing.sm,
  },
  revisionInput: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.sm,
    color: colors.text,
    backgroundColor: colors.background,
    textAlignVertical: 'top',
  },
  versionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  versionLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  currentBadge: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  versionSummary: {
    color: colors.text,
    fontSize: 13,
  },
  restoreButton: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  restoreText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  dangerZone: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.md,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: 6,
  },
});
