// expo-sqlite pulls in a wasm worker that Metro's web bundler can't resolve out
// of the box. Metro picks this `.web.ts` file over `client.ts` for web builds, so
// the real module (and its wasm import chain) is never bundled for `--web` at
// all. The shipped app is Android/iOS; `--web` is only used for quick visual
// checks of screens that don't depend on local persistence.
const noopDb = {
  execAsync: async () => undefined,
  runAsync: async () => ({ lastInsertRowId: 0, changes: 0 }) as unknown,
  getAllAsync: async () => [] as never[],
  getFirstAsync: async () => null,
};

export async function initDatabase() {
  // no-op on web
}

export const db = noopDb as unknown as import('expo-sqlite').SQLiteDatabase;
