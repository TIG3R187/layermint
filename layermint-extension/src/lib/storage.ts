import type { PreviewHistoryItem, SavedRule } from './types';

const RULES_KEY = 'layermint.savedRules';
const HISTORY_KEY = 'layermint.previewHistory';
const GENERATOR_URL_KEY = 'layermint.generateRuleUrl';

async function getStoredArray<T>(key: string): Promise<T[]> {
  const result = await chrome.storage.local.get([key]);
  return Array.isArray(result[key]) ? (result[key] as T[]) : [];
}

async function setStoredArray<T>(key: string, value: T[]) {
  await chrome.storage.local.set({ [key]: value });
}

export function buildEntityId(prefix: string) {
  const unique =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

  return `${prefix}-${unique}`;
}

export async function getSavedRules(domain?: string) {
  const rules = await getStoredArray<SavedRule>(RULES_KEY);
  return domain ? rules.filter((rule) => rule.domain === domain) : rules;
}

export async function upsertSavedRule(rule: SavedRule) {
  const rules = await getStoredArray<SavedRule>(RULES_KEY);
  const nextRules = [...rules.filter((item) => item.id !== rule.id), rule].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt),
  );
  await setStoredArray(RULES_KEY, nextRules);
  return rule;
}

export async function removeSavedRule(ruleId: string) {
  const rules = await getStoredArray<SavedRule>(RULES_KEY);
  await setStoredArray(
    RULES_KEY,
    rules.filter((rule) => rule.id !== ruleId),
  );
}

export async function setSavedRuleEnabled(ruleId: string, enabled: boolean) {
  const rules = await getStoredArray<SavedRule>(RULES_KEY);
  const nextRules = rules.map((rule) =>
    rule.id === ruleId
      ? {
          ...rule,
          enabled,
          updatedAt: new Date().toISOString(),
        }
      : rule,
  );
  await setStoredArray(RULES_KEY, nextRules);
}

export async function getPreviewHistory(domain?: string) {
  const history = await getStoredArray<PreviewHistoryItem>(HISTORY_KEY);
  return domain ? history.filter((item) => item.domain === domain) : history;
}

export async function pushPreviewHistory(item: PreviewHistoryItem) {
  const history = await getStoredArray<PreviewHistoryItem>(HISTORY_KEY);
  const nextHistory = [item, ...history.filter((entry) => entry.id !== item.id)].slice(0, 20);
  await setStoredArray(HISTORY_KEY, nextHistory);
}

export async function getGenerateRuleUrl() {
  const result = await chrome.storage.local.get([GENERATOR_URL_KEY]);
  return typeof result[GENERATOR_URL_KEY] === 'string' ? (result[GENERATOR_URL_KEY] as string) : null;
}

export async function setGenerateRuleUrl(value: string | null) {
  if (value && value.trim()) {
    await chrome.storage.local.set({ [GENERATOR_URL_KEY]: value.trim() });
    return;
  }

  await chrome.storage.local.remove(GENERATOR_URL_KEY);
}

