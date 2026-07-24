import type { RuntimeLogEntry } from './types';

type LogLevel = RuntimeLogEntry['level'];

const LOG_KEY = 'layermint.runtimeLogs';

export async function logEvent(source: string, event: string, meta?: Record<string, unknown>, level: LogLevel = 'info') {
  const entry: RuntimeLogEntry = {
    source,
    event,
    level,
    meta,
    createdAt: new Date().toISOString(),
  };

  const logger = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
  logger(`[Layermint/${source}] ${event}`, meta ?? {});

  try {
    const current = await chrome.storage.local.get([LOG_KEY]);
    const logs = Array.isArray(current[LOG_KEY]) ? (current[LOG_KEY] as RuntimeLogEntry[]) : [];
    await chrome.storage.local.set({ [LOG_KEY]: [entry, ...logs].slice(0, 100) });
  } catch {
    // Ignore storage failures in page contexts.
  }
}

export async function getRuntimeLogs(limit = 12) {
  try {
    const current = await chrome.storage.local.get([LOG_KEY]);
    const logs = Array.isArray(current[LOG_KEY]) ? (current[LOG_KEY] as RuntimeLogEntry[]) : [];
    return logs.slice(0, limit);
  } catch {
    return [];
  }
}

