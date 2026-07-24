import Link from 'next/link';
import type { ReactNode } from 'react';

const navItems = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/pricing', label: 'Billing' },
  { href: '/', label: 'Marketing' },
];

export default function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="section-wrap pb-16 pt-8">
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="panel h-fit p-5 lg:sticky lg:top-28">
          <div className="rounded-[24px] border border-white/10 bg-gradient-to-br from-cyan-300/14 to-white/5 p-5">
            <div className="eyebrow">Workspace</div>
            <h2 className="mt-4 text-2xl font-semibold text-white">Personal OS</h2>
            <p className="mt-2 text-sm text-white/66">
              Own every browser workflow with a shared rule engine, rollback history, and team-ready upgrades.
            </p>
          </div>

          <nav className="mt-5 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/5 px-4 py-3 text-sm text-white/76 transition hover:border-cyan-300/30 hover:bg-cyan-300/10 hover:text-white"
              >
                <span>{item.label}</span>
                <span className="text-white/35">/</span>
              </Link>
            ))}
          </nav>

          <div className="mt-5 rounded-[24px] border border-white/8 bg-slate-950/70 p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-white/45">Premium</div>
            <div className="mt-2 text-lg font-semibold text-white">Pro unlocks synced rules</div>
            <p className="mt-2 text-sm text-white/62">
              Bring cloud history, shared libraries, and company-wide recipes online when you are ready.
            </p>
          </div>

          <div className="mt-5 rounded-[24px] border border-white/8 bg-white/[0.04] p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-white/45">At a glance</div>
            <div className="mt-4 space-y-3 text-sm text-white/66">
              <div className="flex items-center justify-between">
                <span>Workspace mode</span>
                <span className="text-white">Personal</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Guardrails</span>
                <span className="text-white">Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Billing surface</span>
                <span className="text-white">Ready</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 space-y-6">{children}</main>
      </div>
    </div>
  );
}
