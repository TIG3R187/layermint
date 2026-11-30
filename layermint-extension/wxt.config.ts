import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'wxt';

function readEnvValue(filePath: string, key: string) {
  if (!fs.existsSync(filePath)) {
    return undefined;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const line = content
    .split(/\r?\n/)
    .find((entry) => entry.trim().startsWith(`${key}=`) && !entry.trim().startsWith('#'));

  if (!line) {
    return undefined;
  }

  return line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
}

const repoEnvPath = path.resolve(__dirname, '..', '.env');
const extensionEnvPath = path.resolve(__dirname, '.env');
const defaultGenerateRuleUrl =
  readEnvValue(extensionEnvPath, 'LAYERMINT_GENERATE_RULE_URL') ||
  readEnvValue(repoEnvPath, 'NEXT_PUBLIC_GENERATE_RULE_URL') ||
  'http://127.0.0.1:8787/generate-rule';

const supabaseKey =
  readEnvValue(extensionEnvPath, 'LAYERMINT_SUPABASE_KEY') ||
  readEnvValue(repoEnvPath, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ||
  readEnvValue(repoEnvPath, 'NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
  '';

export default defineConfig({
  manifestVersion: 3,
  vite: () => ({
    define: {
      __LAYERMINT_GENERATE_RULE_URL__: JSON.stringify(defaultGenerateRuleUrl),
      __LAYERMINT_SUPABASE_KEY__: JSON.stringify(supabaseKey),
    },
    optimizeDeps: {
      include: ['react', 'react-dom/client'],
    },
  }),
  webExt: {
    startUrls: [process.env.WXT_START_URL || 'https://example.com'],
  },
  manifest: {
    name: 'Layermint',
    version: '0.1.0',
    description: 'AI-powered browser customization workspace',
    icons: {
      16: 'icon-16.png',
      32: 'icon-32.png',
      48: 'icon-48.png',
      128: 'icon-128.png',
    },
    permissions: ['scripting', 'activeTab', 'storage', 'commands'],
    host_permissions: ['<all_urls>'],
    web_accessible_resources: [
      {
        resources: ['icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png', 'icon-192.png'],
        matches: ['<all_urls>'],
      },
    ],
    commands: {
      open_command_bar: {
        suggested_key: {
          default: 'Ctrl+K',
          mac: 'Command+K',
        },
        description: 'Open Layermint command bar',
      },
    },
    action: {
      default_title: 'Layermint',
      default_icon: {
        16: 'icon-16.png',
        32: 'icon-32.png',
      },
    },
  },
});

