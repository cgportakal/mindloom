export interface AiPrivacyContext {
  allowAiProcessing: boolean;
  isVault: boolean;
}

export function assertAiAllowed(context: AiPrivacyContext): void {
  if (!context.allowAiProcessing || context.isVault) {
    throw new Error('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  }
}
