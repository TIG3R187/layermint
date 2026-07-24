export type ExtensionMessage = { action: string; [k: string]: any };

export function sendMessage(message: ExtensionMessage) {
  return new Promise((resolve) => chrome.runtime.sendMessage(message, (res) => resolve(res)));
}
