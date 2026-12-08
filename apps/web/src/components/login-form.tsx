'use client';

import { useState } from 'react';
import type { Messages } from '@mindloom/shared';
import { createSupabaseBrowserClient } from '../lib/supabase/client';

export function LoginForm({ messages }: { messages: Messages }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        setError(signInError.message);
      } else {
        setNotice(messages.checkEmail);
      }
    } finally {
      setPending(false);
    }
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

      {notice ? <p className="status status-success">{notice}</p> : null}
      {error ? <p className="status status-error">{error}</p> : null}
    </form>
  );
}
