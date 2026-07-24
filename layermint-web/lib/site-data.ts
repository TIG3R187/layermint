export type MarketingStat = {
  label: string;
  value: string;
};

export type PricingPlan = {
  name: string;
  price: string;
  caption: string;
  description: string;
  cta: string;
  href: string;
  secondaryCta?: string;
  secondaryHref?: string;
  featured?: boolean;
  bullets: string[];
};

export type DashboardMetric = {
  label: string;
  value: string;
  detail: string;
};

export type DemoRule = {
  id: string;
  name: string;
  domain: string;
  description: string;
  status: 'Live' | 'Draft' | 'Needs review';
};

export type PreviewEvent = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
};

export type ComparisonRow = {
  feature: string;
  starter: string;
  pro: string;
  teams: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type WorkspaceLane = {
  title: string;
  detail: string;
  status: string;
};

export type RolloutStep = {
  title: string;
  detail: string;
};

const founderEmail = process.env.NEXT_PUBLIC_FOUNDER_EMAIL || 'TIG3R187@outlook.com';
const founderContactHref =
  process.env.NEXT_PUBLIC_FOUNDER_CONTACT_URL ||
  `mailto:${founderEmail}?subject=Layermint%20Teams`;
const founderWhatsAppHref =
  process.env.NEXT_PUBLIC_FOUNDER_WHATSAPP_URL ||
  'https://wa.me/2349038180917?text=Hi%2C%20I%20want%20to%20talk%20about%20Layermint%20Teams.';

export const marketingStats: MarketingStat[] = [
  { label: 'Weekly rules applied', value: '18.4k' },
  { label: 'Average time saved', value: '7.2 hrs' },
  { label: 'Shared team recipes', value: '1,240' },
];

export const pricingPlans: PricingPlan[] = [
  {
    name: 'Starter',
    price: 'Free',
    caption: 'For individual experiments',
    description: 'Enough to make Layermint indispensable on the sites you visit every day.',
    cta: 'Start Free',
    href: '/dashboard',
    bullets: [
      '5 active site workspaces',
      'Unlimited local previews',
      'Current-device rule library',
      'Safety guardrails on sensitive flows',
    ],
  },
  {
    name: 'Pro',
    price: '$12/mo',
    caption: 'For power users',
    description: 'Cloud sync, AI-assisted recipe suggestions, and reusable mod patterns across every domain.',
    cta: 'Upgrade To Pro',
    href: process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL || '/dashboard',
    featured: true,
    bullets: [
      'Unlimited sites and saved rules',
      'Cloud sync and version history',
      'Preview history with one-click rollback',
      'Priority generator queue and support',
    ],
  },
  {
    name: 'Teams',
    price: '$18/user',
    caption: 'For shared operating systems',
    description: 'Publish approved rules company-wide and measure time saved across the org.',
    cta: 'Talk To Founder',
    href: founderContactHref,
    secondaryCta: 'WhatsApp Founder',
    secondaryHref: founderWhatsAppHref,
    bullets: [
      'Shared workspace libraries',
      'Admin approvals and visibility controls',
      'Usage analytics and impact reports',
      'Centralized billing and onboarding',
    ],
  },
];

export const dashboardMetrics: DashboardMetric[] = [
  {
    label: 'Active rules',
    value: '27',
    detail: '11 currently live on communication workflows',
  },
  {
    label: 'Previews this week',
    value: '143',
    detail: 'Most requests came from Slack, Gmail, and LinkedIn',
  },
  {
    label: 'Undo restores',
    value: '9',
    detail: 'Safety rollback is doing its job without blocking experimentation',
  },
];

export const demoRules: DemoRule[] = [
  {
    id: 'rule-1',
    name: 'Hide Slack emoji storms',
    domain: 'app.slack.com',
    description: 'Suppress reaction rows unless the author is part of your current channel team.',
    status: 'Live',
  },
  {
    id: 'rule-2',
    name: 'Gmail thread summarizer',
    domain: 'mail.google.com',
    description: 'Adds a one-click thread summary action above the reply editor.',
    status: 'Draft',
  },
  {
    id: 'rule-3',
    name: 'Jira blocker lane',
    domain: 'company.atlassian.net',
    description: 'Pins blocked tickets at the top with a bright warning accent.',
    status: 'Needs review',
  },
];

export const previewTimeline: PreviewEvent[] = [
  {
    id: 'event-1',
    title: 'Live preview restored LinkedIn comments',
    detail: 'Rule adjusted selector scope after the generated mod started hiding author cards.',
    timestamp: '6 min ago',
  },
  {
    id: 'event-2',
    title: 'Saved recipe published to team library',
    detail: 'Notion review sections now auto-collapse after 14 days.',
    timestamp: '18 min ago',
  },
  {
    id: 'event-3',
    title: 'Auth sync connected to Supabase',
    detail: 'Workspace can now persist browser-generated rules after sign-in.',
    timestamp: '1 hr ago',
  },
];

export const pricingComparisonRows: ComparisonRow[] = [
  {
    feature: 'Active site workspaces',
    starter: '5',
    pro: 'Unlimited',
    teams: 'Unlimited + shared libraries',
  },
  {
    feature: 'Preview history and rollback',
    starter: 'Local only',
    pro: 'Cloud history',
    teams: 'Cloud history + approvals',
  },
  {
    feature: 'AI recipe suggestions',
    starter: 'Basic',
    pro: 'Priority suggestions',
    teams: 'Org-tuned suggestions',
  },
  {
    feature: 'Billing and admin controls',
    starter: 'No',
    pro: 'Self-serve',
    teams: 'Centralized',
  },
  {
    feature: 'Usage reporting',
    starter: 'No',
    pro: 'Personal stats',
    teams: 'Team-wide analytics',
  },
];

export const pricingFaqs: FaqItem[] = [
  {
    question: 'Does the free plan already feel useful?',
    answer: 'Yes. The free plan is intentionally enough to make Layermint part of your daily browser habit before you ever think about upgrading.',
  },
  {
    question: 'What changes when I move to Pro?',
    answer: 'Pro turns local wins into durable workflows with synced rules, history, suggestions, and less fear of losing good mods.',
  },
  {
    question: 'Why would a team plan matter?',
    answer: 'Because the same power user who fixes LinkedIn or Jira for themselves usually becomes the person everyone asks to standardize it for the team.',
  },
  {
    question: 'Can I start with Lemon Squeezy and improve billing later?',
    answer: 'Yes. The current UI is built to support hosted checkout now and a fuller customer portal once the billing backend is wired.',
  },
];

export const workspaceLanes: WorkspaceLane[] = [
  {
    title: 'Coverage',
    detail: 'Slack, Gmail, Jira, LinkedIn, and Notion currently drive most of the saved rules in this workspace.',
    status: '5 primary domains',
  },
  {
    title: 'Safety posture',
    detail: 'Sensitive billing and auth flows stay blocked, so experimentation stays out of dangerous surfaces.',
    status: 'Guardrails active',
  },
  {
    title: 'Plan status',
    detail: 'The UI is ready for billing-aware entitlements even when the account is still running in demo mode.',
    status: 'Pro-ready',
  },
];

export const rolloutChecklist: RolloutStep[] = [
  {
    title: 'Publish the first team recipe',
    detail: 'Turn your highest-signal personal mod into an approved shared workflow.',
  },
  {
    title: 'Attach billing and entitlements',
    detail: 'Map Starter, Pro, and Teams to synced storage, recipe sharing, and admin actions.',
  },
  {
    title: 'Add observability to rule generation',
    detail: 'Track failure rates, blocked targets, and the prompts that actually convert into saved rules.',
  },
];

