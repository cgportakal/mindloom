import { memo, useEffect, useState } from 'react';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import {
  formatAttachmentBytes,
  formatAttachmentDuration,
  type MobileAttachment,
} from '../media/attachments';

function metaParts(attachment: MobileAttachment, messages: Messages): string[] {
  const parts: string[] = [];
  const size = formatAttachmentBytes(attachment.fileSizeBytes);
  if (size) {
    parts.push(size);
  }
  const duration = formatAttachmentDuration(attachment.durationSeconds);
  if (duration) {
    parts.push(duration);
  }
  if (attachment.widthPx && attachment.heightPx) {
    parts.push(`${attachment.widthPx}×${attachment.heightPx}`);
  }
  if (attachment.pageCount && attachment.pageCount > 0) {
    parts.push(`${attachment.pageCount} ${messages.attachmentPageCount}`);
  }
  return parts;
}

function MobileAudioPlayer({
  attachment,
  src,
  messages,
}: {
  attachment: MobileAttachment;
  src: string;
  messages: Messages;
}) {
  const player = useAudioPlayer(src);
  const status = useAudioPlayerStatus(player);
  const duration =
    status.duration > 0 ? status.duration : (attachment.durationSeconds ?? 0);
  const current = Math.min(status.currentTime ?? 0, duration > 0 ? duration : status.currentTime ?? 0);

  useEffect(() => {
    player.play();
    return () => {
      try {
        player.pause();
      } catch {
        // The native player may already be released on screen unmount.
      }
    };
  }, [player]);

  function togglePlayback() {
    if (status.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish) {
      void player.seekTo(0);
    }
    player.play();
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Pressable
          style={styles.playButton}
          onPress={togglePlayback}
          accessibilityRole="button"
          accessibilityLabel={status.playing ? messages.attachmentPause : messages.attachmentPlay}
        >
          <Text style={styles.playButtonText}>
            {status.playing ? messages.attachmentPause : messages.attachmentPlay}
          </Text>
        </Pressable>
        <View style={styles.info}>
          <Text style={styles.name}>{attachment.displayName}</Text>
          <Text style={styles.meta}>
            {formatAttachmentDuration(current) ?? '0:00'} /{' '}
            {formatAttachmentDuration(duration) ?? '0:00'}
          </Text>
        </View>
      </View>
      {metaParts(attachment, messages).length > 0 ? (
        <Text style={styles.meta}>{metaParts(attachment, messages).join(' · ')}</Text>
      ) : null}
    </View>
  );
}

/**
 * Audio players are native resources. Keep the card lightweight until the
 * user explicitly taps play, then mount and start the player on demand.
 */
function MobileAudioAttachment({
  attachment,
  messages,
}: {
  attachment: MobileAttachment;
  messages: Messages;
}) {
  const [activated, setActivated] = useState(false);
  const src = attachment.signedUrl;

  if (activated && src) {
    return <MobileAudioPlayer attachment={attachment} src={src} messages={messages} />;
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Pressable
          style={styles.playButton}
          onPress={() => setActivated(true)}
          accessibilityRole="button"
          accessibilityLabel={messages.attachmentPlay}
          hitSlop={4}
        >
          <Text style={styles.playButtonText}>{messages.attachmentPlay}</Text>
        </Pressable>
        <View style={styles.info}>
          <Text style={styles.name}>{attachment.displayName}</Text>
          {metaParts(attachment, messages).length > 0 ? (
            <Text style={styles.meta}>{metaParts(attachment, messages).join(' · ')}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function MobileImageAttachment({
  attachment,
  src,
  messages,
}: {
  attachment: MobileAttachment;
  src: string;
  messages: Messages;
}) {
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => void Linking.openURL(src)}
        accessibilityRole="imagebutton"
        accessibilityLabel={attachment.displayName}
      >
        <Image source={{ uri: src }} style={styles.image} resizeMode="cover" />
      </Pressable>
      <Text style={styles.name}>{attachment.displayName}</Text>
      {metaParts(attachment, messages).length > 0 ? (
        <Text style={styles.meta}>{metaParts(attachment, messages).join(' · ')}</Text>
      ) : null}
    </View>
  );
}

function MobileExternalAttachment({
  attachment,
  src,
  messages,
}: {
  attachment: MobileAttachment;
  src: string;
  messages: Messages;
}) {
  const badge =
    attachment.kind === 'video'
      ? messages.mobileKindVideo
      : (attachment.extension ?? messages.attachmentFileGeneric);
  const meta = metaParts(attachment, messages);

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{attachment.displayName}</Text>
          {meta.length > 0 ? <Text style={styles.meta}>{meta.join(' · ')}</Text> : null}
        </View>
        <Pressable
          style={styles.openButton}
          onPress={() => void Linking.openURL(src)}
          accessibilityRole="button"
        >
          <Text style={styles.openButtonText}>{messages.attachmentOpen}</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>{messages.attachmentOpenExternalHint}</Text>
    </View>
  );
}

export const MobileAttachmentView = memo(function MobileAttachmentView({
  attachment,
  messages,
}: {
  attachment: MobileAttachment;
  messages: Messages;
}) {
  if (!attachment.signedUrl) {
    return (
      <View style={styles.card}>
        <Text style={styles.name}>{attachment.displayName}</Text>
        <Text style={styles.error}>{messages.mediaUnavailable}</Text>
      </View>
    );
  }

  if (attachment.kind === 'audio') {
    return <MobileAudioAttachment attachment={attachment} messages={messages} />;
  }

  if (attachment.kind === 'image') {
    return (
      <MobileImageAttachment
        attachment={attachment}
        src={attachment.signedUrl}
        messages={messages}
      />
    );
  }

  return (
    <MobileExternalAttachment
      attachment={attachment}
      src={attachment.signedUrl}
      messages={messages}
    />
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  meta: {
    color: colors.mutedText,
    fontSize: 12,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
  },
  hint: {
    color: colors.mutedText,
    fontSize: 11,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  playButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  playButtonText: {
    color: colors.primaryText,
    fontWeight: '700',
    fontSize: 13,
  },
  badge: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: colors.background,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  openButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  openButtonText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
});
