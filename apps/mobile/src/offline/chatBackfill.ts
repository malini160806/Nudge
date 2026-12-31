import { chatApi } from '../api/chat';
import { chatRepository } from '../db/chatRepository';
import { kvMetaRepository } from '../db/kvMetaRepository';

const PAGE_SIZE = 50;
// Generous but bounded, so a pathological account can never make this loop forever.
const MAX_PAGES = 200;

function doneKey(conversationId: string) {
  return `chatBackfilled:${conversationId}`;
}

function cursorKey(conversationId: string) {
  return `chatBackfillCursor:${conversationId}`;
}

/**
 * Restores a conversation's full history by walking backward through the
 * cursor-paginated `GET /chat/conversations/:id/messages` endpoint (newest
 * page first, then progressively older ones). Runs to completion once per
 * conversation — on a fresh install or a new device this repopulates local
 * SQLite from nothing; once the "done" flag is set it's a no-op on every
 * later launch, so it never re-fetches the same history repeatedly.
 *
 * This only ever reads — it never goes through POST /chat/messages — so
 * restoring history can never re-trigger AI extraction or recreate a task.
 * Progress (the resume cursor) is saved after every page, so an interrupted
 * backfill (app killed mid-walk) picks up where it left off instead of
 * restarting or losing messages.
 */
export async function backfillChatHistory(conversationId: string): Promise<void> {
  if (await kvMetaRepository.get(doneKey(conversationId))) return;

  let cursor = (await kvMetaRepository.get(cursorKey(conversationId))) ?? undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const batch = await chatApi.listMessages(conversationId, cursor, PAGE_SIZE);
    if (batch.length === 0) break;

    await chatRepository.upsertMany(batch);

    const last = batch[batch.length - 1];
    if (!last) break;
    cursor = last.id;
    await kvMetaRepository.set(cursorKey(conversationId), cursor);

    if (batch.length < PAGE_SIZE) break;
  }

  await kvMetaRepository.set(doneKey(conversationId), new Date().toISOString());
}
