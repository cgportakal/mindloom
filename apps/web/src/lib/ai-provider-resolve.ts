import {
  createGoogleEmbeddingProvider,
  createGoogleEnrichmentProvider,
  createGoogleMediaProvider,
  createOpenAiEmbeddingProvider,
  createOpenRouterProvider,
  type EmbeddingProvider,
  type EnrichmentProvider,
  type MediaProvider,
} from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { byokProviderFor, type ByokProvider } from './ai-credentials';
import { resolveEnrichmentProvider } from './ai-provider';
import { resolveEmbeddingProvider } from './embedding-provider';
import { resolveMediaProvider } from './media-provider';
import { reportServerError } from './observability';

interface CredentialRow {
  api_key: string;
  model: string | null;
}

export interface UserAiCredential {
  apiKey: string;
  model: string | null;
}

/**
 * Kullanıcının Vault'ta şifreli saklanan anahtarını worker için çözer.
 * Yalnızca service_role RPC'si çağrılır; anahtar loglanmaz.
 */
export async function loadUserCredential(
  admin: SupabaseClient,
  userId: string,
  provider: ByokProvider,
): Promise<UserAiCredential | null> {
  const { data, error } = await admin.rpc('read_user_ai_credential', {
    p_user_id: userId,
    p_provider: provider,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  const row = data[0] as CredentialRow;
  if (typeof row?.api_key !== 'string' || row.api_key.trim().length === 0) {
    return null;
  }

  return {
    apiKey: row.api_key,
    model: typeof row.model === 'string' && row.model.trim().length > 0 ? row.model : null,
  };
}

function runtimeProvider(value: string | undefined, fallback: string): string {
  return (value ?? fallback).trim().toLowerCase();
}

/**
 * BYOK anahtarı varsa onu (billing_source=user_byok), yoksa platform
 * sağlayıcısını kullanır. Hiçbiri yapılandırılmamışsa null döner.
 */
export async function resolveEnrichmentProviderForUser(
  admin: SupabaseClient,
  userId: string,
): Promise<EnrichmentProvider | null> {
  const runtime = runtimeProvider(process.env.AI_PROVIDER, 'stub');
  const byokName = byokProviderFor(runtime);

  if (byokName) {
    const credential = await loadUserCredential(admin, userId, byokName);

    if (credential) {
      if (byokName === 'gemini') {
        return createGoogleEnrichmentProvider({
          apiKey: credential.apiKey,
          model: credential.model ?? process.env.AI_MODEL?.trim() ?? undefined,
          billingSource: 'user_byok',
        });
      }

      if (byokName === 'openrouter') {
        return createOpenRouterProvider({
          apiKey: credential.apiKey,
          model: credential.model ?? process.env.AI_MODEL?.trim() ?? undefined,
          billingSource: 'user_byok',
        });
      }
    }
  }

  try {
    return resolveEnrichmentProvider();
  } catch (error) {
    await reportServerError(error, {
      source: 'ai_provider_resolve',
      action: 'resolve_enrichment_provider',
      code: 'AI_PROVIDER_NOT_CONFIGURED',
    });
    return null;
  }
}

export async function resolveMediaProviderForUser(
  admin: SupabaseClient,
  userId: string,
): Promise<MediaProvider | null> {
  const runtime = runtimeProvider(process.env.MEDIA_PROVIDER, 'stub');

  if (runtime === 'stub' || runtime === '') {
    return resolveMediaProvider();
  }

  if (runtime === 'google' || runtime === 'gemini') {
    const credential = await loadUserCredential(admin, userId, 'gemini');

    if (credential) {
      return createGoogleMediaProvider({
        apiKey: credential.apiKey,
        model: credential.model ?? process.env.MEDIA_MODEL?.trim() ?? undefined,
        billingSource: 'user_byok',
      });
    }
  }

  try {
    return resolveMediaProvider();
  } catch (error) {
    await reportServerError(error, {
      source: 'ai_provider_resolve',
      action: 'resolve_media_provider',
      code: 'MEDIA_PROVIDER_NOT_CONFIGURED',
    });
    return null;
  }
}

export async function resolveEmbeddingProviderForUser(
  admin: SupabaseClient,
  userId: string,
): Promise<EmbeddingProvider | null> {
  const runtime = runtimeProvider(process.env.EMBEDDING_PROVIDER, 'local');

  // BYOK modeli sohbet modeli olabilir; embedding için yalnızca embedding
  // modellerini dikkate al, aksi halde env varsayılanına dön.
  const modelFor = (credentialModel: string | null): string | undefined => {
    if (credentialModel && /embedding/i.test(credentialModel)) {
      return credentialModel;
    }
    return process.env.EMBEDDING_MODEL?.trim() || undefined;
  };

  if (runtime === 'google' || runtime === 'gemini') {
    const credential = await loadUserCredential(admin, userId, 'gemini');

    if (credential) {
      return createGoogleEmbeddingProvider({
        apiKey: credential.apiKey,
        model: modelFor(credential.model),
        billingSource: 'user_byok',
      });
    }
  }

  if (runtime === 'openai') {
    const credential = await loadUserCredential(admin, userId, 'openai');

    if (credential) {
      return createOpenAiEmbeddingProvider({
        apiKey: credential.apiKey,
        model: modelFor(credential.model),
        billingSource: 'user_byok',
      });
    }
  }

  try {
    return resolveEmbeddingProvider();
  } catch (error) {
    await reportServerError(error, {
      source: 'ai_provider_resolve',
      action: 'resolve_embedding_provider',
      code: 'EMBEDDING_PROVIDER_NOT_CONFIGURED',
    });
    return null;
  }
}
