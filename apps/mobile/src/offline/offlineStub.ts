/** Deterministic id for the local-only "I'm offline..." placeholder reply, shared
 * between useChat (which creates it) and syncManager (which removes it once the
 * real reply for the same clientMessageId arrives from the server). */
export function offlineStubId(clientMessageId: string) {
  return `offline-stub:${clientMessageId}`;
}
