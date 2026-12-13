'use client';

import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import { createChannelLinkCode, type LinkCodeState } from '../app/settings/channels/actions';

const initialState: LinkCodeState = { status: 'idle' };

export function ChannelLinkPanel({
  messages,
  botUsername,
}: {
  messages: Messages;
  botUsername: string | null;
}) {
  const [state, action, pending] = useActionState(createChannelLinkCode, initialState);

  return (
    <div className="byok-form">
      <h2 className="panel-title">{messages.channelsTelegramTitle}</h2>
      <p className="status">{messages.channelsTelegramBody}</p>

      {botUsername ? (
        <p className="status">
          {messages.channelsBotUsername}: <strong>@{botUsername}</strong>
        </p>
      ) : (
        <p className="status">{messages.channelsBotMissing}</p>
      )}

      <form action={action}>
        <input type="hidden" name="channel" value="telegram" />
        <button className="serendipity-button primary" type="submit" disabled={pending}>
          {pending ? messages.channelsGenerating : messages.channelsGenerate}
        </button>
      </form>

      {state.status === 'success' && state.code ? (
        <div className="channel-code">
          <div className="status">{messages.channelsCodeHint}</div>
          <code className="channel-code-value">{state.code}</code>
          <div className="status">
            {messages.channelsCommandHint}{' '}
            <code>/start {state.code}</code>
          </div>
          {state.expiresAt ? (
            <div className="status">
              {messages.channelsExpires}:{' '}
              {new Date(state.expiresAt).toLocaleTimeString(
                document.documentElement.lang === 'en' ? 'en-US' : 'tr-TR',
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {state.status === 'error' ? (
        <p className="status">{messages.channelsCodeError}</p>
      ) : null}
    </div>
  );
}
