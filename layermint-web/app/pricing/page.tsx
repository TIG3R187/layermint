import PricingCards from '../../components/PricingCards';
import { pricingComparisonRows, pricingFaqs } from '../../lib/site-data';

const roiNotes = [
  {
    title: 'First-week payoff',
    body: 'A few saved rules usually remove enough small friction to make the extension feel mandatory before week two.',
  },
  {
    title: 'Upgrade trigger',
    body: 'People move to Pro when they stop wanting to lose good rules across browsers, laptops, or teammates.',
  },
  {
    title: 'Team motion',
    body: 'Teams buy when a visible recipe becomes part of a shared workflow, not because they need another analytics dashboard.',
  },
];

export default function PricingPage() {
  return (
    <div className="section-wrap py-16">
      <div className="mx-auto max-w-3xl text-center">
        <div className="eyebrow">Pricing</div>
        <h1 className="mt-5 text-4xl font-semibold text-white sm:text-5xl md:text-6xl">Choose the layer that fits your workflow.</h1>
        <p className="mt-5 text-base text-white/68 sm:text-lg">
          Start free, add sync when you need it, then publish team-wide rules when Layermint becomes part of how work gets done.
        </p>
      </div>

      <div className="mt-12">
        <PricingCards />
      </div>

      <div className="panel mt-10 p-6">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <div className="text-sm uppercase tracking-[0.2em] text-white/45">Billing model</div>
            <div className="mt-2 text-xl font-semibold text-white">Simple subscriptions</div>
            <p className="mt-3 text-sm text-white/64">Use hosted Lemon Squeezy checkout today, then add a fuller billing portal once your subscription flow is live.</p>
          </div>
          <div>
            <div className="text-sm uppercase tracking-[0.2em] text-white/45">Entitlements</div>
            <div className="mt-2 text-xl font-semibold text-white">Product-gated upgrades</div>
            <p className="mt-3 text-sm text-white/64">Pro and Team plans map cleanly to synced storage, organization libraries, and admin workflows.</p>
          </div>
          <div>
            <div className="text-sm uppercase tracking-[0.2em] text-white/45">Rollout path</div>
            <div className="mt-2 text-xl font-semibold text-white">Solo to org</div>
            <p className="mt-3 text-sm text-white/64">One person shows a better Slack or Gmail flow, then the company asks for the same uplift everywhere.</p>
          </div>
        </div>
      </div>

      <section className="mt-12 grid gap-5 lg:grid-cols-3">
        {roiNotes.map((note) => (
          <div key={note.title} className="card">
            <div className="text-sm uppercase tracking-[0.22em] text-white/45">ROI</div>
            <h2 className="mt-4 text-2xl font-semibold text-white">{note.title}</h2>
            <p className="mt-4 text-sm text-white/66">{note.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-12">
        <div className="card overflow-hidden p-0">
          <div className="border-b border-white/8 px-6 py-5">
            <div className="eyebrow">Compare Plans</div>
            <h2 className="mt-4 text-3xl font-semibold text-white">A clean path from solo habit to shared system.</h2>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[1.1fr_0.6fr_0.6fr_0.8fr] border-b border-white/8 bg-white/[0.03] px-6 py-4 text-sm uppercase tracking-[0.18em] text-white/45">
                <div>Capability</div>
                <div>Starter</div>
                <div>Pro</div>
                <div>Teams</div>
              </div>
              {pricingComparisonRows.map((row) => (
                <div key={row.feature} className="grid grid-cols-[1.1fr_0.6fr_0.6fr_0.8fr] border-b border-white/8 px-6 py-5 text-sm text-white/72 last:border-b-0">
                  <div className="font-medium text-white">{row.feature}</div>
                  <div>{row.starter}</div>
                  <div>{row.pro}</div>
                  <div>{row.teams}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-5 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="card">
          <div className="eyebrow">Budget Story</div>
          <h2 className="mt-4 text-4xl font-semibold text-white">This should feel easier to justify than another passive AI seat.</h2>
          <p className="mt-4 text-white/68">
            Layermint is not an extra tab. It changes the tabs people already live in, which is why the spend reads like saved time rather than software overhead.
          </p>
          <div className="mt-6 rounded-[24px] border border-cyan-300/18 bg-cyan-300/10 p-5">
            <div className="text-sm uppercase tracking-[0.22em] text-cyan-100/70">Practical rollout</div>
            <div className="mt-3 text-xl font-semibold text-white">Start with hosted checkout, prove usage, then layer in full billing automation once conversions are real.</div>
          </div>
        </div>

        <div className="grid gap-4">
          {pricingFaqs.map((faq) => (
            <div key={faq.question} className="card">
              <div className="text-lg font-semibold text-white">{faq.question}</div>
              <p className="mt-3 text-sm text-white/66">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 pb-10">
        <div className="panel p-8 md:p-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="eyebrow">Decision Point</div>
              <h2 className="mt-4 text-4xl font-semibold text-white">Free gets the habit. Pro keeps the wins. Teams turns it into infrastructure.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="/dashboard" className="btn-secondary">Open Dashboard</a>
              <a href={process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL || '/dashboard'} className="btn-primary">Upgrade To Pro</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

