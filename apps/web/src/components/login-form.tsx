'use client';

import { useEffect, useState } from 'react';
import { authErrorMessage, type Messages } from '@mindloom/shared';
import { createSupabaseBrowserClient } from '../lib/supabase/client';
import { LiveStatus } from './live-status';

export function LoginForm({ messages }: { messages: Messages }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const devEmail = process.env.NEXT_PUBLIC_DEV_AUTH_EMAIL?.trim() ?? '';
  const devPassword = process.env.NEXT_PUBLIC_DEV_AUTH_PASSWORD ?? '';
  const autoLoginEnabled =
    process.env.NODE_ENV !== 'production' && devEmail.length > 0 && devPassword.length > 0;
  const [autoPending, setAutoPending] = useState(autoLoginEnabled);

  useEffect(() => {
    if (!autoLoginEnabled) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: devEmail,
          password: devPassword,
        });
        if (cancelled) {
          return;
        }
        if (authError) {
          setError(authErrorMessage(authError, messages, messages.mobileAutoLoginFailed));
          setAutoPending(false);
          return;
        }
        window.location.assign('/');
      } catch (autoLoginError) {
        if (!cancelled) {
          setError(authErrorMessage(autoLoginError, messages, messages.mobileAutoLoginFailed));
          setAutoPending(false);
        }
      }
    })().catch(() => {
      if (!cancelled) {
        setError(messages.mobileAutoLoginFailed);
        setAutoPending(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [autoLoginEnabled, devEmail, devPassword, messages]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signInError) {
        setError(authErrorMessage(signInError, messages));
      } else {
        setNotice(messages.checkEmail);
      }
    } catch (submitError) {
      setError(authErrorMessage(submitError, messages));
    } finally {
      setPending(false);
    }
  }

  if (autoPending) {
    return (
      <div className="card">
        <p className="status">{messages.loginAutoPending}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card">
      <h1 className="title">{messages.loginTitle}</h1>
      <p className="subtitle">{messages.tagline}</p>

      <label className="field">
        <span>{messages.emailLabel}</span>
        <input
          className="input"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={messages.emailPlaceholder}
        />
      </label>

      <button className="button" type="submit" disabled={pending}>
        {pending ? messages.saving : messages.sendMagicLink}
      </button>

      <LiveStatus message={notice} tone="success" />
      <LiveStatus message={error} tone="error" />
    </form>
  );
}
