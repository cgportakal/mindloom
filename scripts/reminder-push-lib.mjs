export const PUSH_BATCH_SIZE = 100;

/**
 * Builds Expo push messages for due reminders. Multiple devices per user each
 * receive their own message.
 * @param {Array<{id: string, node_id: string, user_id: string}>} reminders
 * @param {Map<string, string[]>} tokensByUser
 * @param {Map<string, string>} titlesByNode
 * @param {string} body
 * @returns {Array<Record<string, unknown>>}
 */
export function buildPushMessages(reminders, tokensByUser, titlesByNode, body) {
  const messages = [];

  for (const reminder of reminders) {
    const tokens = tokensByUser.get(reminder.user_id) ?? [];
    for (const token of tokens) {
      messages.push({
        to: token,
        title: titlesByNode.get(reminder.node_id) || 'MindLoom',
        body,
        sound: 'default',
        channelId: 'reminders',
        data: { nodeId: reminder.node_id, reminderId: reminder.id },
      });
    }
  }

  return messages;
}

/**
 * Due-node lookup for reminder push; Vault nodes are excluded so their titles
 * never reach a notification. Missing titles fall back to the generic app name.
 * @param {string[]} nodeIds
 * @returns {string}
 */
export function buildNodeTitlesQuery(nodeIds) {
  const ids = nodeIds.map((id) => encodeURIComponent(String(id))).join(',');
  return `mind_nodes?select=id,title&id=in.(${ids})&is_vault=eq.false`;
}

export function chunkMessages(messages, size = PUSH_BATCH_SIZE) {
  const chunks = [];
  const safeSize = Math.max(1, Math.floor(size));

  for (let index = 0; index < messages.length; index += safeSize) {
    chunks.push(messages.slice(index, index + safeSize));
  }

  return chunks;
}

export function countTickets(payload) {
  const tickets = Array.isArray(payload?.data) ? payload.data : [];
  let ok = 0;
  let failed = 0;

  for (const ticket of tickets) {
    if (ticket && ticket.status === 'ok') {
      ok += 1;
    } else {
      failed += 1;
    }
  }

  return { ok, failed };
}
