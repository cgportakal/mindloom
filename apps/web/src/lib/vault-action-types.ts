export type VaultActionErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'PIN_FORMAT'
  | 'PIN_MISMATCH'
  | 'INVALID_PIN'
  | 'CONFIG_MISSING'
  | 'FAILED';

export type VaultActionResult =
  | { status: 'success' }
  | { status: 'error'; code: VaultActionErrorCode };

export type SetIdeaVaultErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'PIN_REQUIRED'
  | 'VAULT_LOCKED'
  | 'FAILED';

export type SetIdeaVaultResult =
  | { status: 'success' }
  | { status: 'error'; code: SetIdeaVaultErrorCode };
