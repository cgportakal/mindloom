import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileAttachmentView } from '../../src/components/mobile-attachment';
import { MobileLogin } from '../../src/components/mobile-login';
import { MobileVaultUnlock } from '../../src/components/mobile-vault-unlock';
import { SocraticCoachPanel } from '../../src/components/ai/socratic-coach-panel';
import { DocumentSynthesisPanel } from '../../src/components/ai/document-synthesis-panel';
import { MarketResearchPanel } from '../../src/components/ai/market-research-panel';
import { AdvisoryBoardPanel } from '../../src/components/ai/advisory-board-panel';
import { ActionPlanPanel } from '../../src/components/ai/action-plan-panel';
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

const messages = getMessages('tr');

function entryTypeLabel(entryType: string): string {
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

function errorMessage(error: unknown): string {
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
  }, [clearLoadedIdea, ideaId, session]);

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
    [clearLoadedIdea, ideaId, session],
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
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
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

  const latestRevisionByEntry = new Map<string, string>();
  for (const revision of revisions) {
    if (!latestRevisionByEntry.has(revision.timeline_entry_id)) {
      latestRevisionByEntry.set(revision.timeline_entry_id, revision.corrected_text);
    }
  }
  const attachmentGroups = groupMobileAttachments(attachments);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topbar}>
        <View style={styles.topbarLinks}>
          <Pressable onPress={() => router.push('/ideas')}>
            <Text style={styles.link}>{messages.mobileBack}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/')}>
            <Text style={styles.link}>{messages.mobileCaptureLink}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/vault')}>
            <Text style={styles.link}>{messages.mobileVaultTitle}</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.title}>
        {idea ? ideaDisplayTitle(idea, messages.untitledIdea) : messages.mobileVersionsTitle}
      </Text>

      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {feedback ? <Text style={styles.success}>{feedback}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {idea ? (
        <Pressable onPress={() => void toggleVault()} disabled={vaultBusy}>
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
              <Pressable onPress={startEditing}>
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
                onChangeText={changeContent}
              />
              <View style={styles.editActions}>
                <Pressable onPress={cancelEditing} disabled={saving}>
                  <Text style={styles.link}>{messages.mobileCancel}</Text>
                </Pressable>
                <Pressable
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
        <SocraticCoachPanel
          ideaId={idea.id}
          locale="tr"
          allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
          isVault={idea.is_vault}
          messages={messages}
          onChanged={() => void refreshAfterPanelChange('socratic')}
        />
      ) : null}

      {idea ? (
        <DocumentSynthesisPanel
          ideaId={idea.id}
          locale="tr"
          allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
          isVault={idea.is_vault}
          messages={messages}
          onChanged={() => void refreshAfterPanelChange('synthesis')}
        />
      ) : null}

      {idea ? (
        <MarketResearchPanel
          ideaId={idea.id}
          locale="tr"
          allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
          isVault={idea.is_vault}
          messages={messages}
        />
      ) : null}

      {idea ? (
        <AdvisoryBoardPanel
          ideaId={idea.id}
          locale="tr"
          allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
          isVault={idea.is_vault}
          messages={messages}
          onChanged={() => void refreshAfterPanelChange('advisoryPivot')}
        />
      ) : null}

      {idea ? (
        <ActionPlanPanel
          ideaId={idea.id}
          locale="tr"
          allowAiProcessing={idea.allow_ai_processing && !idea.is_vault}
          isVault={idea.is_vault}
          messages={messages}
          onChanged={() => void refreshAfterPanelChange('actionPlan')}
        />
      ) : null}

      {idea ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{messages.mobileTimelineTitle}</Text>
          {!busy && timeline.length === 0 ? (
            <Text style={styles.muted}>{messages.mobileTimelineEmpty}</Text>
          ) : null}
          {timeline.map((entry) => {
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
              <View style={styles.timelineCard} key={entry.id}>
                <View style={styles.versionMeta}>
                  <Text style={styles.timelineType}>{entryTypeLabel(entry.entry_type)}</Text>
                  <Text style={styles.muted}>
                    {new Date(entry.created_at).toLocaleString('tr-TR')}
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
          })}
        </View>
      ) : null}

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
                  {new Date(version.created_at).toLocaleString('tr-TR')}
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
    </ScrollView>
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
