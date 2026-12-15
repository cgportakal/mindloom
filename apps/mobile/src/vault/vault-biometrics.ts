export type VaultBiometricOutcome = 'ok' | 'unavailable' | 'failed';

/**
 * Native modül eski development build'de henüz yoksa (cihaz yeniden derlenmeden)
 * çökme yerine 'unavailable' döner; kullanıcı Vault PIN'i ile devam eder.
 */
function hasLocalAuthenticationModule(): boolean {
  const expo = (
    globalThis as {
      expo?: { modules?: Record<string, unknown> };
    }
  ).expo;
  return Boolean(expo?.modules?.ExpoLocalAuthentication);
}

export async function authenticateVaultBiometrics(params: {
  promptMessage: string;
  cancelLabel: string;
}): Promise<VaultBiometricOutcome> {
  if (!hasLocalAuthenticationModule()) {
    return 'unavailable';
  }

  try {
    const localAuth = await import('expo-local-authentication');
    const hasHardware = await localAuth.hasHardwareAsync();
    const enrolled = await localAuth.isEnrolledAsync();
    if (!hasHardware || !enrolled) {
      return 'unavailable';
    }

    const result = await localAuth.authenticateAsync({
      promptMessage: params.promptMessage,
      cancelLabel: params.cancelLabel,
      disableDeviceFallback: false,
    });

    return result.success ? 'ok' : 'failed';
  } catch {
    return 'unavailable';
  }
}
