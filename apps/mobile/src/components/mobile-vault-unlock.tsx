import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { authenticateVaultBiometrics } from '../vault/vault-biometrics';
import {
  markVaultUnlocked,
  validateVaultPinSetup,
} from '../vault/vault-access';
import {
  setVaultPin,
  verifyVaultPin,
} from '../vault/vault-api';

export function MobileVaultUnlock({
  supabase,
  userId,
  hasPin,
  messages,
  onUnlocked,
}: {
  supabase: SupabaseClient;
  userId: string;
  hasPin: boolean;
  messages: Messages;
  onUnlocked: () => void;
}) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function biometric() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const outcome = await authenticateVaultBiometrics({
        promptMessage: messages.mobileVaultLockedTitle,
        cancelLabel: messages.mobileBack,
      });
      if (outcome === 'ok') {
        markVaultUnlocked(userId);
        onUnlocked();
        return;
      }
      setError(
        outcome === 'unavailable'
          ? messages.mobileVaultBiometricUnavailable
          : messages.mobileVaultBiometricFailed,
      );
    } catch {
      setError(messages.mobileVaultBiometricFailed);
    } finally {
      setBusy(false);
    }
  }

  async function submitPin() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);

    try {
      if (hasPin) {
        if (!/^[0-9]{4,6}$/.test(pin)) {
          setError(messages.mobileVaultPinInvalid);
          return;
        }
        const ok = await verifyVaultPin(supabase, pin);
        if (!ok) {
          setError(messages.mobileVaultPinWrong);
          return;
        }
      } else {
        const validation = validateVaultPinSetup(pin, confirmPin);
        if (!validation.ok) {
          setError(
            validation.code === 'MISMATCH'
              ? messages.mobileVaultPinMismatch
              : messages.mobileVaultPinInvalid,
          );
          return;
        }
        await setVaultPin(supabase, pin);
      }

      markVaultUnlocked(userId);
      setPin('');
      setConfirmPin('');
      onUnlocked();
    } catch {
      setError(messages.mobileVaultFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.description}>
        {hasPin ? messages.mobileVaultLockedDescription : messages.mobileVaultPinSetupDescription}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={messages.mobileVaultBiometricButton}
        accessibilityState={{ disabled: busy, busy }}
        style={styles.primaryButton}
        onPress={() => void biometric()}
        disabled={busy}
      >
        <Text style={styles.primaryText}>{messages.mobileVaultBiometricButton}</Text>
      </Pressable>

      <Text style={styles.label}>{messages.mobileVaultPinLabel}</Text>
      <TextInput
        style={styles.input}
        value={pin}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={6}
        placeholder={messages.vaultPinPlaceholder}
        placeholderTextColor={colors.mutedText}
        accessibilityLabel={messages.mobileVaultPinLabel}
        onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 6))}
      />

      {!hasPin ? (
        <>
          <Text style={styles.label}>{messages.mobileVaultPinConfirmLabel}</Text>
          <TextInput
            style={styles.input}
            value={confirmPin}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder={messages.vaultPinPlaceholder}
            placeholderTextColor={colors.mutedText}
            accessibilityLabel={messages.mobileVaultPinConfirmLabel}
            onChangeText={(value) => setConfirmPin(value.replace(/\D/g, '').slice(0, 6))}
          />
        </>
      ) : null}

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasPin ? messages.mobileVaultPinUnlockButton : messages.mobileVaultPinSetupButton
        }
        accessibilityState={{ disabled: busy, busy }}
        style={styles.secondaryButton}
        onPress={() => void submitPin()}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text style={styles.link}>
            {hasPin ? messages.mobileVaultPinUnlockButton : messages.mobileVaultPinSetupButton}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  description: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  primaryText: {
    color: colors.background,
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
  },
  label: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: 16,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
});
