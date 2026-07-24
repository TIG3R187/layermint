export type RulePayload = {
  js?: string;
  safe_js?: string;
  css?: string;
  revert?: string;
  explanation?: string;
};

export type PreviewRunMeta = {
  source?: 'provider' | 'fallback' | 'test' | 'blocked' | 'extension' | 'unknown';
  provider?: string;
  model?: string;
  requestId?: string;
  latencyMs?: number;
  generatorUrl?: string;
  receivedAt?: string;
};

export type PreviewResponse = {
  success?: boolean;
  data?: RulePayload;
  error?: { message?: string } | string;
  meta?: PreviewRunMeta;
  requestId?: string;
} & RulePayload;

export type SavedRule = {
  id: string;
  domain: string;
  name: string;
  instruction: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  payload: RulePayload;
  meta?: PreviewRunMeta;
};

export type PreviewHistoryItem = {
  id: string;
  domain: string;
  instruction: string;
  explanation: string;
  createdAt: string;
  status: 'previewed' | 'saved' | 'restored';
  payload: RulePayload;
  meta?: PreviewRunMeta;
};

export type RuntimeLogEntry = {
  source: string;
  event: string;
  level: 'info' | 'warn' | 'error';
  meta?: Record<string, unknown>;
  createdAt: string;
};
