import type { PreviewResponse } from '../lib/types';

export async function generateRulePreview(instruction: string, domain: string, url: string): Promise<PreviewResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'generate-preview', payload: { instruction, domain, url } }, (response) => {
      if (chrome.runtime.lastError) {
        resolve({
          success: false,
          error: chrome.runtime.lastError.message || 'Failed to reach the Layermint background worker.',
          meta: {
            source: 'extension',
            receivedAt: new Date().toISOString(),
          },
        });
        return;
      }

      resolve((response ?? {}) as PreviewResponse);
    });
  });
}

