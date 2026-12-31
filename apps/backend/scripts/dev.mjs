#!/usr/bin/env node
// Reliable dev-server launcher for Windows.
//
// Problem this solves: a leftover `node dist/main` (or an orphaned previous
// `nest start --watch` child) can keep port 3000 even after its parent dev
// session ended, so the *next* `npm run start:dev` silently fails to bind and
// the app keeps talking to stale, possibly-broken code. This script detects
// that, verifies the occupying process is actually a Nudge backend process
// (never anything else), reclaims the port, makes sure the Prisma client
// matches the current schema, then launches Nest with proper signal handling
// so Ctrl+C / SIGTERM close Prisma connections cleanly instead of leaking
// another orphan.
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 3000;
const BACKEND_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const BACKEND_DIR_NORMALIZED = BACKEND_DIR.replace(/\//g, '\\').toLowerCase();

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => tester.close(() => resolve(true)));
    tester.listen(port, '0.0.0.0');
  });
}

function psQuery(command) {
  if (process.platform !== 'win32') return '';
  try {
    return execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function findPortOwnerPid(port) {
  const out = psQuery(`Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess`);
  const pid = Number(out);
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

function getProcessCommandLine(pid) {
  return psQuery(`(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}").CommandLine`);
}

/** Only ever true for a `node`/`dist/main` or `nest` process whose command line names THIS backend's own absolute path. */
function isStaleNudgeBackendProcess(commandLine) {
  if (!commandLine) return false;
  const normalized = commandLine.replace(/\//g, '\\').toLowerCase();
  if (!normalized.includes(BACKEND_DIR_NORMALIZED)) return false;
  return normalized.includes('dist\\main') || normalized.includes('@nestjs\\cli\\bin\\nest.js');
}

async function reclaimPort() {
  if (await isPortFree(PORT)) return;

  const pid = findPortOwnerPid(PORT);
  if (!pid) {
    console.error(`[dev] Port ${PORT} is already in use, and the owning process could not be identified (not on Windows, or insufficient permissions). Free it manually and re-run.`);
    process.exit(1);
  }

  const commandLine = getProcessCommandLine(pid);
  console.log(`[dev] Port ${PORT} is occupied by PID ${pid}: ${commandLine || '(command line unavailable)'}`);

  if (!isStaleNudgeBackendProcess(commandLine)) {
    console.error(
      `[dev] Refusing to terminate PID ${pid} — its command line does not match this project's backend (${BACKEND_DIR}).\n` +
        `[dev] Another application owns port ${PORT}. Free it yourself (or set PORT to something else) and re-run.`,
    );
    process.exit(1);
  }

  console.log(`[dev] PID ${pid} is a stale Nudge backend process (command line confirms it belongs to ${BACKEND_DIR}). Stopping it...`);
  psQuery(`Stop-Process -Id ${pid} -Force -ErrorAction SilentlyContinue`);

  for (let attempt = 0; attempt < 10; attempt++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isPortFree(PORT)) {
      console.log(`[dev] Port ${PORT} is free.`);
      return;
    }
  }

  console.error(`[dev] Port ${PORT} is still occupied after attempting to stop PID ${pid}. Aborting.`);
  process.exit(1);
}

function regeneratePrismaClient() {
  console.log('[dev] Regenerating Prisma client from the current schema...');
  const prismaCli = path.join(BACKEND_DIR, 'node_modules', 'prisma', 'build', 'index.js');
  execFileSync(process.execPath, [prismaCli, 'generate'], { cwd: BACKEND_DIR, stdio: 'inherit' });
}

/**
 * `nest start --watch` spawns its own child (`dist/main`) to run the app.
 * On Windows, killing just the `nest` process does not cascade to that
 * grandchild — it's exactly how this project's stale-process bug kept
 * happening (an orphaned `dist/main` surviving its parent and squatting
 * port 3000 for the next `npm run start:dev`). `taskkill /T` kills a PID's
 * entire descendant tree, so we use it for shutdown instead of a plain
 * `child.kill()`. This is a targeted, by-PID tree kill — never `/IM node.exe`,
 * which would hit every unrelated Node process on the machine.
 */
function killTree(pid, { force }) {
  try {
    execFileSync('taskkill', ['/PID', String(pid), '/T', ...(force ? ['/F'] : [])], { stdio: 'ignore' });
  } catch {
    // Already exited, or nothing left to kill — fine either way.
  }
}

function startNest() {
  console.log('[dev] Starting NestJS in watch mode...');
  const nestCli = path.join(BACKEND_DIR, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');
  // Spawned directly (no shell) so SIGINT/SIGTERM reach this child process
  // itself rather than an intermediate cmd.exe that would swallow them.
  const child = spawn(process.execPath, [nestCli, 'start', '--watch'], { cwd: BACKEND_DIR, stdio: 'inherit' });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('\n[dev] Shutting down — giving Nest a chance to close Prisma connections cleanly...');
    killTree(child.pid, { force: false });
    // Fall back to a forceful tree-kill if graceful shutdown hasn't finished
    // in time, so a hung process can never again survive as an orphan.
    setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) {
        console.log('[dev] Still running after the grace period — forcing it closed.');
        killTree(child.pid, { force: true });
      }
    }, 5000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  child.on('exit', (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

async function main() {
  await reclaimPort();
  regeneratePrismaClient();
  startNest();
}

main().catch((error) => {
  console.error('[dev] Startup failed:', error);
  process.exit(1);
});
