import Link from 'next/link';
import { marketingStats } from '../lib/site-data';

export default function Hero() {
  return (
    <section className="section-wrap grid gap-10 pb-20 pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pb-28 lg:pt-24">
      <div>
        <div className="eyebrow">AI-Powered Browser Layer</div>
        <h1 className="mt-6 max-w-4xl text-4xl font-semibold leading-[0.95] text-white sm:text-5xl md:text-7xl">
          Type the web you wish existed.
        </h1>
        <p className="mt-6 max-w-2xl text-base text-white/74 sm:text-lg md:text-xl">
          Layermint turns plain-English requests into safe browser-side modifications,
          so Gmail, Slack, Jira, LinkedIn, and every other daily app finally work the way you do.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className="btn-primary">
            Launch Workspace
          </Link>
          <Link href="/pricing" className="btn-secondary">
            View Plans
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          {marketingStats.map((stat) => (
            <span key={stat.label} className="stat-pill">
              <strong className="mr-2 text-white">{stat.value}</strong>
              {stat.label}
            </span>
          ))}
        </div>
      </div>

      <div className="panel overflow-hidden p-6">
        <div className="rounded-[24px] border border-white/8 bg-slate-950/70 p-5">
          <div className="flex items-center justify-between text-sm text-white/58">
            <span>Demo domain</span>
            <span className="rounded-full bg-cyan-300/12 px-3 py-1 text-cyan-100">
              mail.google.com
            </span>
          </div>
          <div className="mt-3 text-sm leading-7 text-white/52">
            This is a marketing sample, not a live connection to the page you are viewing. The real active domain appears inside the extension when you open Layermint on an actual site.
          </div>

          <div className="mt-5 rounded-[22px] border border-white/8 bg-white/5 p-5">
            <div className="text-xs uppercase tracking-[0.24em] text-white/45">
              Demo prompt
            </div>
            <div className="mt-3 text-lg font-medium text-white">
              Add a one-click summarize button to every Gmail thread and collapse quoted history by default.
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] border border-emerald-300/18 bg-emerald-300/8 p-4">
              <div className="text-xs uppercase tracking-[0.22em] text-emerald-100/70">
                Generator Output
              </div>
              <div className="mt-2 text-sm text-white/70">
                Scoped CSS + reversible content-script patch with preview-safe undo.
              </div>
            </div>
            <div className="rounded-[22px] border border-white/10 bg-slate-900/70 p-4">
              <div className="text-xs uppercase tracking-[0.22em] text-white/45">
                Safety Layer
              </div>
              <div className="mt-2 text-sm text-white/70">
                Sensitive flows stay blocked, previews stay local, every change is reversible.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
