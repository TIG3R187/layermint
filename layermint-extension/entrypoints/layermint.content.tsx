import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { defineContentScript } from 'wxt/utils/define-content-script';
import CommandBar from '../src/components/CommandBar';
import { logEvent } from '../src/lib/logger';
import { autoApplyRules } from '../src/lib/preview';
import { isSensitiveUrl } from '../src/lib/safety';
import { getSavedRules } from '../src/lib/storage';

let rootContainer: HTMLDivElement | null = null;
let root: Root | null = null;

function isTextInputTarget(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  if (!element) {
    return false;
  }

  return Boolean(element.closest('input, textarea, select, [contenteditable="true"]'));
}

function mountCommandBar() {
  if (document.getElementById('layermint-root')) {
    return;
  }

  rootContainer = document.createElement('div');
  rootContainer.id = 'layermint-root';
  document.body.appendChild(rootContainer);

  root = createRoot(rootContainer);
  root.render(React.createElement(CommandBar, { onClose: unmountCommandBar }));
}

function unmountCommandBar() {
  root?.unmount();
  rootContainer?.remove();
  root = null;
  rootContainer = null;
}

async function hydrateSavedRules() {
  if (isSensitiveUrl(window.location.href)) {
    return;
  }

  const rules = await getSavedRules(window.location.hostname);
  autoApplyRules(rules);
  await logEvent('content', 'saved-rules-applied', { count: rules.filter((rule) => rule.enabled).length });
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    void hydrateSavedRules();

    chrome.runtime.onMessage.addListener((message) => {
      if (message?.action === 'show-command-bar') {
        mountCommandBar();
      }
    });

    window.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !isTextInputTarget(event.target)) {
        event.preventDefault();
        mountCommandBar();
      }
    });
  },
});

