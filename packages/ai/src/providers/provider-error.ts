export class AiProviderError extends Error {
  readonly code: string;
  readonly status: number | undefined;

  constructor(code: string, status?: number) {
    super(code);
    this.name = 'AiProviderError';
    this.code = code;
    this.status = status;
  }
}
