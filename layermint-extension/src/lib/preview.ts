import type { RulePayload, SavedRule } from './types';

const STYLE_PREFIX = 'layermint-style-';

function getStyleId(id: string) {
  return `${STYLE_PREFIX}${id}`;
}

function injectPageScript(source: string) {
  const script = document.createElement('script');
  script.setAttribute('data-layermint-runtime', 'true');
  script.textContent = source;
  document.documentElement.appendChild(script);
  script.remove();
}

function buildApplyScript(id: string, styleId: string, payload: RulePayload) {
  const executableJs = payload.js || payload.safe_js || '';
  return `(function() {
    var runtime = window.__LAYERMINT_RUNTIME__ = window.__LAYERMINT_RUNTIME__ || { cleanups: {} };
    var previousCleanup = window.layermint_revert;
    var cleanup = null;

    try {
      ${executableJs}
    } catch (error) {
      console.error('[Layermint] Rule execution failed', error);
    }

    if (typeof window.layermint_revert === 'function') {
      cleanup = window.layermint_revert;
    }

    runtime.cleanups[${JSON.stringify(id)}] = function() {
      try {
        if (typeof cleanup === 'function') {
          cleanup();
        }
      } catch (error) {
        console.error('[Layermint] Rule cleanup failed', error);
      }

      var styleNode = document.getElementById(${JSON.stringify(styleId)});
      if (styleNode && styleNode.parentNode) {
        styleNode.parentNode.removeChild(styleNode);
      }

      delete runtime.cleanups[${JSON.stringify(id)}];

      if (typeof previousCleanup === 'function') {
        window.layermint_revert = previousCleanup;
      } else {
        try {
          delete window.layermint_revert;
        } catch (_error) {
          window.layermint_revert = undefined;
        }
      }
    };
  })();`;
}

function buildUndoScript(id: string) {
  return `(function() {
    var runtime = window.__LAYERMINT_RUNTIME__;
    var cleanup = runtime && runtime.cleanups ? runtime.cleanups[${JSON.stringify(id)}] : null;

    if (typeof cleanup === 'function') {
      cleanup();
      return;
    }
  })();`;
}

export function normalizePayload(input: unknown): RulePayload {
  if (input && typeof input === 'object') {
    const candidate = 'data' in input && !(input as RulePayload).js && !(input as RulePayload).css ? (input as { data: RulePayload }).data : (input as RulePayload);

    return {
      js: typeof candidate.js === 'string' ? candidate.js : undefined,
      safe_js: typeof candidate.safe_js === 'string' ? candidate.safe_js : undefined,
      css: typeof candidate.css === 'string' ? candidate.css : undefined,
      revert: typeof candidate.revert === 'string' ? candidate.revert : undefined,
      explanation: typeof candidate.explanation === 'string' ? candidate.explanation : 'Preview ready.',
    };
  }

  return {
    explanation: 'Preview ready.',
  };
}

export function undoAppliedRule(id: string) {
  const styleId = getStyleId(id);
  injectPageScript(buildUndoScript(id));
  const styleNode = document.getElementById(styleId);
  if (styleNode) {
    styleNode.remove();
  }
}

export function applyRulePayload(id: string, payload: RulePayload) {
  undoAppliedRule(id);

  const styleId = getStyleId(id);
  if (payload.css) {
    const style = document.createElement('style');
    style.id = styleId;
    style.setAttribute('data-layermint-preview', id);
    style.textContent = payload.css;
    document.head.appendChild(style);
  }

  injectPageScript(buildApplyScript(id, styleId, payload));
}

export function autoApplyRules(rules: SavedRule[]) {
  rules
    .filter((rule) => rule.enabled)
    .forEach((rule) => {
      applyRulePayload(rule.id, rule.payload);
    });
}

