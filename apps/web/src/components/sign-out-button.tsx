'use client';

import type { Messages } from '@mindloom/shared';
import { createSupabaseBrowserClient } from '../lib/supabase/client';

export function SignOutButton({ messages }: { messages: Messages }) {
  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    window.location.reload();
  }

  return (
    <button className="button button-secondary" type="button" onClick={signOut}>
      {messages.signOut}
    </button>
  );
}
