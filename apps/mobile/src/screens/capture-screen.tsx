import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { colors, spacing } from '@mindloom/ui-tokens';
import { AppHeader } from '../components/app-header';
import { ListSkeleton } from '../components/list-skeleton';
import { MobileLogin } from '../components/mobile-login';
import { StatusBanner } from '../components/status-banner';
import { useLocaleSettings, useMessages } from '../i18n/locale-context';
import { enqueueCapture } from '../db/capture-queue';
import { subscribeToCaptureQueue } from '../db/capture-events';
import { useCaptureQueue } from '../hooks/use-capture-queue';
import { useSession } from '../hooks/use-session';
import { getSupabaseClient } from '../lib/supabase';
import { clearSyncedCapturesWithMedia } from '../media/capture-media-cleanup';
import { persistMediaFile, removePersistedMediaFile } from '../media/media-files';
import {
  DOCUMENT_PICKER_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  documentMimeFor,
} from '../sync/media';
import type { WidgetCaptureMode } from '../widgets/capture-intent';

interface PendingMedia {
  kind: 'voice' | 'image' | 'video' | 'document';
  uri: string;
  mimeType: string;
  sizeBytes: number;
  fileName: string | null;
  durationMs: number | null;
  width: number | null;
  height: number | null;
}

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export interface WidgetCaptureIntent {
  mode: WidgetCaptureMode;
  id: number;
}

interface CaptureScreenProps {
  widgetIntent?: WidgetCaptureIntent | null;
}

type FeedbackVariant = 'success' | 'error' | 'warning' | 'info';
type FeedbackRetry = 'sync' | 'save';

interface CaptureFeedback {
  message: string;
  variant: FeedbackVariant;
  retry?: FeedbackRetry;
}

export default function CaptureScreen({ widgetIntent = null }: CaptureScreenProps) {
  const messages = useMessages();
  const { locale, setLocale } = useLocaleSettings();
  const { session, loading, error: sessionError, retry: retrySession } = useSession();
  const {
    summary,
    recent,
    syncing,
    lastResult,
    isOnline,
    syncNow,
    refresh,
    retry,
    remove,
    clearSynced,
  } = useCaptureQueue(session?.user.id);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<CaptureFeedback | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<PendingMedia | null>(null);
  const pendingMediaRef = useRef<PendingMedia | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const handledWidgetIntentRef = useRef<number | null>(null);
  const recordingStartRef = useRef(false);
  const mountedRef = useRef(true);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  function showFeedback(message: string, variant: FeedbackVariant, retry?: FeedbackRetry) {
    if (mountedRef.current) {
      setFeedback({ message, variant, retry });
    }
  }

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  function replacePendingMedia(next: PendingMedia | null) {
    const previous = pendingMediaRef.current;
    pendingMediaRef.current = next;
    setPendingMedia(next);
    if (previous && previous.uri !== next?.uri) {
      void removePersistedMediaFile(previous.uri);
    }
  }

  function clearPendingMedia(removeFile: boolean) {
    const previous = pendingMediaRef.current;
    pendingMediaRef.current = null;
    setPendingMedia(null);
    if (removeFile && previous) {
      void removePersistedMediaFile(previous.uri);
    }
  }

  function mediaErrorMessage(error: unknown): string {
    return error instanceof Error && error.message === 'MEDIA_TOO_LARGE'
      ? messages.mobileMediaTooLarge
      : messages.mobileMediaError;
  }

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    return subscribeToCaptureQueue(() => {
      void refresh().catch(() => {
        if (mountedRef.current) {
          showFeedback(messages.mobileQueueActionFailed, 'error', 'sync');
        }
      });
      if (session) {
        void syncNow().catch(() => {
          if (mountedRef.current) {
            showFeedback(messages.mobileSyncError, 'error', 'sync');
          }
        });
      }
    });
  }, [messages, refresh, session, syncNow]);

  useEffect(() => {
    if (
      !session ||
      !widgetIntent ||
      handledWidgetIntentRef.current === widgetIntent.id
    ) {
      return;
    }

    if (widgetIntent.mode === 'voice' && mediaBusy) {
      return;
    }

    handledWidgetIntentRef.current = widgetIntent.id;
    setFeedback(null);

    if (widgetIntent.mode === 'text') {
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    if (recorderState.isRecording || recordingStartRef.current) {
      return;
    }

    Keyboard.dismiss();
    inputRef.current?.blur();
    recordingStartRef.current = true;
    setMediaError(null);
    void (async () => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!mountedRef.current) {
          return;
        }
        if (!permission.granted) {
          setMediaError(messages.mobileMicrophonePermission);
          return;
        }

        try {
          await recorder.prepareToRecordAsync();
          if (mountedRef.current) {
            recorder.record();
          }
        } catch {
          if (mountedRef.current) {
            setMediaError(messages.mobileMediaError);
          }
        }
      } finally {
        recordingStartRef.current = false;
      }
    })();
  }, [mediaBusy, messages, recorderState.isRecording, session, widgetIntent]);

  if (loading) {
    return (
      <View style={styles.loadingShell}>
        <AppHeader title={messages.appName} />
        <ListSkeleton label={messages.loadingLabel} />
      </View>
    );
  }

  if (sessionError) {
    return (
      <View style={styles.loading}>
        <Text style={styles.sessionError} accessibilityLiveRegion="polite">
          {messages.mobileSessionLoadFailed}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.mobileRetry}
          hitSlop={8}
          onPress={retrySession}
          style={styles.retryButton}
        >
          <Text style={styles.link}>{messages.mobileRetry}</Text>
        </Pressable>
      </View>
    );
  }

  if (!session) {
    return <MobileLogin messages={messages} />;
  }

  async function toggleRecording() {
    if (mediaBusy) {
      return;
    }

    setMediaError(null);

    if (recorderState.isRecording) {
      setMediaBusy(true);
      try {
        const durationMs = Math.max(
          recorderState.durationMillis,
          Math.round(recorder.currentTime * 1000),
        );
        await recorder.stop();
        const uri = recorder.uri;
        if (!uri) {
          throw new Error('RECORDING_URI_MISSING');
        }

        const media = await persistMediaFile(uri, Crypto.randomUUID(), {
          maxBytes: MAX_AUDIO_BYTES,
        });
        replacePendingMedia({
          kind: 'voice',
          uri: media.uri,
          mimeType: 'audio/mp4',
          sizeBytes: media.sizeBytes,
          fileName: null,
          durationMs,
          width: null,
          height: null,
        });
      } catch (error) {
        setMediaError(mediaErrorMessage(error));
      } finally {
        setMediaBusy(false);
      }
      return;
    }

    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setMediaError(messages.mobileMicrophonePermission);
      return;
    }

    Keyboard.dismiss();
    inputRef.current?.blur();
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      setMediaError(messages.mobileMediaError);
    }
  }

  async function pickImage(source: 'camera' | 'library') {
    if (mediaBusy) {
      return;
    }

    setMediaError(null);
    setMediaBusy(true);

    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setMediaError(messages.mobileCameraPermission);
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });

      const asset = result.canceled ? null : result.assets[0];
      if (!asset) {
        return;
      }

      const media = await persistMediaFile(asset.uri, Crypto.randomUUID(), {
        maxBytes: MAX_IMAGE_BYTES,
      });
      replacePendingMedia({
        kind: 'image',
        uri: media.uri,
        mimeType: asset.mimeType ?? 'image/jpeg',
        sizeBytes: asset.fileSize ?? media.sizeBytes,
        fileName: null,
        durationMs: null,
        width: asset.width || null,
        height: asset.height || null,
      });
    } catch (error) {
      setMediaError(mediaErrorMessage(error));
    } finally {
      setMediaBusy(false);
    }
  }

  async function pickVideo() {
    if (mediaBusy) {
      return;
    }

    setMediaError(null);
    setMediaBusy(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
      });

      const asset = result.canceled ? null : result.assets[0];
      if (!asset) {
        return;
      }

      if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_VIDEO_BYTES) {
        setMediaError(messages.mobileVideoTooLarge);
        return;
      }

      const media = await persistMediaFile(asset.uri, Crypto.randomUUID(), {
        maxBytes: MAX_VIDEO_BYTES,
      });

      replacePendingMedia({
        kind: 'video',
        uri: media.uri,
        mimeType: asset.mimeType ?? 'video/mp4',
        sizeBytes: asset.fileSize ?? media.sizeBytes,
        fileName: asset.fileName ?? null,
        durationMs: asset.duration ?? null,
        width: asset.width || null,
        height: asset.height || null,
      });
    } catch (error) {
      setMediaError(
        error instanceof Error && error.message === 'MEDIA_TOO_LARGE'
          ? messages.mobileVideoTooLarge
          : mediaErrorMessage(error),
      );
    } finally {
      setMediaBusy(false);
    }
  }

  async function pickDocument() {
    if (mediaBusy) {
      return;
    }

    setMediaError(null);
    setMediaBusy(true);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [...DOCUMENT_PICKER_MIME_TYPES],
        copyToCacheDirectory: false,
        multiple: false,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      if (!asset) {
        return;
      }

      if (typeof asset.size === 'number' && asset.size > MAX_DOCUMENT_BYTES) {
        setMediaError(messages.mobileDocumentTooLarge);
        return;
      }

      const media = await persistMediaFile(asset.uri, Crypto.randomUUID(), {
        maxBytes: MAX_DOCUMENT_BYTES,
      });
      replacePendingMedia({
        kind: 'document',
        uri: media.uri,
        mimeType: asset.mimeType ?? documentMimeFor(asset.name),
        sizeBytes: asset.size ?? media.sizeBytes,
        fileName: asset.name ?? null,
        durationMs: null,
        width: null,
        height: null,
      });
    } catch (error) {
      setMediaError(
        error instanceof Error && error.message === 'MEDIA_TOO_LARGE'
          ? messages.mobileDocumentTooLarge
          : mediaErrorMessage(error),
      );
    } finally {
      setMediaBusy(false);
    }
  }

  async function saveCapture() {
    const cleanText = text.trim();
    if (
      (!cleanText && !pendingMedia) ||
      saving ||
      mediaBusy ||
      recorderState.isRecording
    ) {
      return;
    }

    const userId = session?.user.id;
    if (!userId) {
      showFeedback(messages.mobileAuthRequired, 'warning');
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      await enqueueCapture({
        clientMutationId: Crypto.randomUUID(),
        userId,
        text: cleanText,
        locale,
        captureSource: 'mobile_quick',
        capturedAt: new Date().toISOString(),
        captureKind: pendingMedia?.kind ?? 'text',
        mediaUri: pendingMedia?.uri,
        mediaMimeType: pendingMedia?.mimeType,
        mediaSizeBytes: pendingMedia?.sizeBytes,
        mediaFileName: pendingMedia?.fileName ?? undefined,
        mediaDurationMs: pendingMedia?.durationMs ?? undefined,
        mediaWidth: pendingMedia?.width ?? undefined,
        mediaHeight: pendingMedia?.height ?? undefined,
      });

      setText('');
      clearPendingMedia(false);
      showFeedback(messages.mobileSavedLocal, 'success');
      await refresh();
      const result = await syncNow();

      if (result.authRequired) {
        showFeedback(messages.mobileAuthRequired, 'warning');
      } else if (result.workspaceError || result.workspaceErrorCode) {
        showFeedback(messages.mobileSyncWorkspaceFailed, 'error', 'sync');
      } else if (result.error || result.errorCode) {
        showFeedback(messages.mobileSyncError, 'error', 'sync');
      } else if (result.failed > 0) {
        showFeedback(messages.mobileSyncFailedFinal, 'error', 'sync');
      } else if (result.synced > 0) {
        showFeedback(messages.mobileSynced, 'success');
      }
    } catch {
      showFeedback(messages.mobileSyncError, 'error', 'sync');
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    try {
      const userId = session?.user.id;
      if (userId) {
        await clearSyncedCapturesWithMedia(userId);
      }
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        showFeedback(messages.mobileSignOutFailed, 'error');
      }
    } catch {
      if (mountedRef.current) {
        showFeedback(messages.mobileSignOutFailed, 'error');
      }
    }
  }

  const pendingCount = summary.pending + summary.retryWait + summary.syncing;
  const canSave =
    Boolean(text.trim() || pendingMedia) && !saving && !mediaBusy && !recorderState.isRecording;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader
          title={messages.appName}
          subtitle={session.user.email}
          links={['/ideas']}
          right={
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={messages.language}
                hitSlop={8}
                onPress={() => setLocale(locale === 'tr' ? 'en' : 'tr')}
              >
                <Text style={styles.link}>{locale === 'tr' ? 'EN' : 'TR'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={messages.mobileSignOut}
                hitSlop={8}
                onPress={() => {
                  void signOut().catch(() => {
                    if (mountedRef.current) {
                      setFeedback({ message: messages.mobileSignOutFailed, variant: 'error' });
                    }
                  });
                }}
              >
                <Text style={styles.link}>{messages.mobileSignOut}</Text>
              </Pressable>
            </>
          }
        />

        <Text style={styles.title}>{messages.mobileCaptureTitle}</Text>

        <TextInput
          ref={inputRef}
          style={styles.textarea}
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          placeholder={messages.mobileCapturePlaceholder}
          placeholderTextColor={colors.mutedText}
          accessibilityLabel={messages.mobileCapturePlaceholder}
        />

        {recorderState.isRecording ? (
          <View style={styles.recordingRow}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText} accessibilityLiveRegion="polite">
              {messages.mobileVoiceRecording} {formatDuration(recorderState.durationMillis)}
            </Text>
          </View>
        ) : null}

        {pendingMedia ? (
          <View style={styles.mediaPreviewCard}>
            {pendingMedia.kind === 'image' ? (
              <Image source={{ uri: pendingMedia.uri }} style={styles.mediaImage} />
            ) : pendingMedia.kind === 'document' ? (
              <Text style={styles.mediaLabel}>
                {messages.mobileKindDocument}{pendingMedia.fileName ? ' - ' + pendingMedia.fileName : ''}
              </Text>
            ) : pendingMedia.kind === 'video' ? (
              <Text style={styles.mediaLabel}>
                {messages.mobileKindVideo}{' - '}
                {pendingMedia.fileName ?? formatDuration(pendingMedia.durationMs ?? 0)}
              </Text>
            ) : (
              <Text style={styles.mediaLabel}>
                {messages.mobileKindVoice}{' - '}{formatDuration(pendingMedia.durationMs ?? 0)}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.mobileRemoveMedia}
              hitSlop={8}
              onPress={() => clearPendingMedia(true)}
              disabled={mediaBusy}
              style={styles.mediaRemove}
            >
              <Text style={styles.link}>{messages.mobileRemoveMedia}</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.mediaButtons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              recorderState.isRecording ? messages.mobileStopRecording : messages.mobileVoice
            }
            style={[
              styles.mediaButton,
              recorderState.isRecording && styles.mediaButtonRecording,
            ]}
            onPress={() => void toggleRecording()}
            disabled={mediaBusy || saving}
          >
            <Text style={styles.mediaButtonText}>
              {recorderState.isRecording ? messages.mobileStopRecording : messages.mobileVoice}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileCamera}
            style={styles.mediaButton}
            onPress={() => void pickImage('camera')}
            disabled={mediaBusy || saving}
          >
            <Text style={styles.mediaButtonText}>{messages.mobileCamera}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileLibrary}
            style={styles.mediaButton}
            onPress={() => void pickImage('library')}
            disabled={mediaBusy || saving}
          >
            <Text style={styles.mediaButtonText}>{messages.mobileLibrary}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileVideo}
            style={styles.mediaButton}
            onPress={() => void pickVideo()}
            disabled={mediaBusy || saving}
          >
            <Text style={styles.mediaButtonText}>{messages.mobileVideo}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileDocument}
            style={styles.mediaButton}
            onPress={() => void pickDocument()}
            disabled={mediaBusy || saving}
          >
            <Text style={styles.mediaButtonText}>{messages.mobileDocument}</Text>
          </Pressable>
        </View>

        {mediaError ? (
          <Text style={styles.mediaError} accessibilityLiveRegion="polite">
            {mediaError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.mobileSave}
          accessibilityState={{ disabled: !canSave, busy: saving || mediaBusy }}
          style={[styles.button, !canSave && styles.buttonDisabled]}
          onPress={() => void saveCapture()}
          disabled={!canSave}
        >
          {saving || mediaBusy ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <Text style={styles.buttonText}>{messages.mobileSave}</Text>
          )}
        </Pressable>

        {feedback ? (
          <StatusBanner
            message={feedback.message}
            tone={feedback.variant}
            retryLabel={feedback.retry ? messages.mobileRetry : undefined}
            onRetry={
              feedback.retry === 'sync'
                ? () => {
                    void syncNow().catch(() => {
                      showFeedback(messages.mobileSyncError, 'error', 'sync');
                    });
                  }
                : feedback.retry === 'save'
                  ? () => {
                      void saveCapture();
                    }
                  : undefined
            }
            retryDisabled={feedback.retry === 'sync' ? !isOnline || syncing : saving}
          />
        ) : null}

        <View style={styles.queueCard}>
          <View style={styles.topbar}>
            <Text style={styles.sectionTitle}>{messages.mobileQueue}</Text>
            <Text style={styles.muted}>
              {isOnline ? 'online' : 'offline'} · {pendingCount} {messages.mobilePending}
            </Text>
          </View>

          {lastResult?.workspaceError || lastResult?.workspaceErrorCode ? (
            <Text style={styles.mediaError} accessibilityLiveRegion="polite">
              {messages.mobileSyncWorkspaceFailed}
            </Text>
          ) : null}
          {lastResult && !lastResult.workspaceError && !lastResult.workspaceErrorCode &&
          (lastResult.error || lastResult.errorCode) ? (
            <Text style={styles.mediaError} accessibilityLiveRegion="polite">
              {messages.mobileSyncError}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileSyncNow}
            accessibilityState={{ disabled: !isOnline || syncing, busy: syncing }}
            style={[styles.secondaryButton, (!isOnline || syncing) && styles.buttonDisabled]}
            onPress={() => {
              void syncNow().catch(() => {
                if (mountedRef.current) {
                  showFeedback(messages.mobileSyncError, 'error', 'sync');
                }
              });
            }}
            disabled={!isOnline || syncing}
          >
            <Text style={styles.secondaryButtonText}>
              {syncing ? '...' : messages.mobileSyncNow}
            </Text>
          </Pressable>

          {summary.synced > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.mobileClearSynced}
              hitSlop={8}
              style={styles.clearButton}
              onPress={() => {
                void clearSynced().catch(() => {
                  if (mountedRef.current) {
                    showFeedback(messages.mobileQueueActionFailed, 'error', 'sync');
                  }
                });
              }}
            >
              <Text style={styles.action}>{messages.mobileClearSynced}</Text>
            </Pressable>
          ) : null}

          {recent.length === 0 ? (
            <Text style={styles.muted}>{messages.mobileNoQueue}</Text>
          ) : (
            recent.map((capture) => {
              const kindLabel =
                capture.captureKind === 'voice'
                  ? messages.mobileKindVoice
                  : capture.captureKind === 'image'
                    ? messages.mobileKindImage
                    : capture.captureKind === 'video'
                      ? messages.mobileKindVideo
                      : capture.captureKind === 'document'
                        ? messages.mobileKindDocument
                        : messages.mobileKindText;

              return (
                <View key={capture.clientMutationId} style={styles.queueItem}>
                  {capture.captureKind === 'image' && capture.mediaUri ? (
                    <Image source={{ uri: capture.mediaUri }} style={styles.queueThumb} />
                  ) : null}
                  <Text style={styles.queueText}>
                    {capture.text ||
                      ((capture.captureKind === 'voice' || capture.captureKind === 'video') &&
                      capture.mediaDurationMs
                        ? `${kindLabel} · ${formatDuration(capture.mediaDurationMs)}`
                        : kindLabel)}
                  </Text>
                  <View style={styles.queueFooter}>
                    <Text style={styles.muted}>
                      {kindLabel} ·{' '}
                      {capture.status === 'synced'
                        ? messages.mobileSynced
                        : capture.status === 'failed'
                          ? messages.mobileSyncFailedFinal
                          : messages.mobileSavedLocal}
                    </Text>
                    {capture.status === 'failed' ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={messages.mobileRetry}
                        hitSlop={8}
                        onPress={() => {
                          void retry(capture.clientMutationId).catch(() => {
                            if (mountedRef.current) {
                              showFeedback(messages.mobileQueueActionFailed, 'error', 'sync');
                            }
                          });
                        }}
                        disabled={!isOnline || syncing}
                      >
                        <Text
                          style={[styles.action, (!isOnline || syncing) && styles.buttonDisabled]}
                        >
                          {messages.mobileRetry}
                        </Text>
                      </Pressable>
                    ) : null}
                    {capture.status === 'synced' || capture.status === 'failed' ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={messages.mobileRemove}
                        hitSlop={8}
                        onPress={() => {
                          void remove(capture.clientMutationId).catch(() => {
                            if (mountedRef.current) {
                              showFeedback(messages.mobileQueueActionFailed, 'error', 'sync');
                            }
                          });
                        }}
                      >
                        <Text style={styles.action}>{messages.mobileRemove}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  loadingShell: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    paddingTop: 64,
    gap: spacing.md,
  },
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionError: {
    color: colors.danger,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  retryButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  container: {
    padding: spacing.lg,
    paddingTop: 64,
    gap: spacing.md,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  topbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brand: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: spacing.md,
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
    flexShrink: 1,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  textarea: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  recordingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  recordingText: {
    color: colors.danger,
    fontWeight: '600',
  },
  mediaPreviewCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  mediaImage: {
    width: '100%',
    height: 180,
    borderRadius: 10,
  },
  mediaLabel: {
    color: colors.text,
    fontWeight: '600',
  },
  mediaRemove: {
    alignSelf: 'flex-end',
  },
  mediaButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mediaButton: {
    flexGrow: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  mediaButtonRecording: {
    borderColor: colors.danger,
  },
  mediaButtonText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  mediaError: {
    color: colors.danger,
    fontSize: 12,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.primaryText,
    fontWeight: '700',
  },
  feedback: {
    color: colors.success,
    fontSize: 13,
  },
  queueCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.md,
    backgroundColor: colors.surface,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  queueItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  queueThumb: {
    width: 64,
    height: 64,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  queueText: {
    color: colors.text,
    marginBottom: 4,
  },
  queueFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  action: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  clearButton: {
    alignSelf: 'flex-end',
    marginBottom: spacing.xs,
  },
});
