import Hero from '../components/Hero';
import PricingCards from '../components/PricingCards';

const featureCards = [
  {
    title: 'Extension-first magic',
    body: 'Cmd/Ctrl+K opens Layermint on any site, generates a scoped change, and previews it before you commit.',
  },
  {
    title: 'Safe by design',
    body: 'Sensitive flows stay blocked, previews remain reversible, and saved rules carry explicit undo logic.',
  },
  {
    title: 'Team-ready from day one',
    body: 'Billing, shared libraries, and admin-approved recipes turn a personal superpower into a company asset.',
  },
];

const siteHighlights = [
  'Slack without reaction clutter',
  'Gmail threads with instant summarization',
  'Jira boards that surface blockers first',
  'Notion pages that auto-collapse stale sections',
];

const recipeExamples = [
  {
    title: 'Sales cockpit',
    body: 'Hide noisy LinkedIn sidebars, pin mutual contacts, and surface prospect comments that mention competitors.',
  },
  {
    title: 'Ops cleanup',
    body: 'Collapse old Notion sections, re-rank Jira blockers, and float overdue approvals above everything else.',
  },
  {
    title: 'Founder mode',
    body: 'Turn Gmail into a triage surface with summaries, color-coded VIP threads, and one-click archive macros.',
  },
];

const flywheel = [
  'A power user fixes one annoying workflow in public.',
  'That rule turns into a reusable recipe people copy instantly.',
  'Shared libraries and billing become the natural next step.',
];

const closingStats = [
  {
    title: 'Local-first trust',
    body: 'The preview happens in your browser before a rule becomes part of your permanent environment.',
  },
  {
    title: 'Sticky by default',
    body: 'Every good rule makes the original product feel a little worse without Layermint, which is exactly the moat.',
  },
];

export default function HomePage() {
  return (
    <>
      <Hero />

      <section className="section-wrap pb-10">
        <div className="grid gap-5 lg:grid-cols-3">
          {featureCards.map((feature) => (
            <div key={feature.title} className="card">
              <h3 className="text-2xl font-semibold text-white">{feature.title}</h3>
              <p className="mt-3 text-sm text-white/66">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-wrap grid gap-6 py-14 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="card">
          <div className="eyebrow">Where It Hooks In</div>
          <h2 className="mt-4 text-4xl font-semibold text-white">Every annoying browser workflow becomes editable.</h2>
          <p className="mt-4 text-white/68">
            Layermint does not replace your tools. It wraps them with a personal behavior layer that reflects the way you actually work.
          </p>
          <div className="mt-6 grid gap-3">
            {siteHighlights.map((highlight) => (
              <div key={highlight} className="rounded-[22px] border border-white/8 bg-slate-950/55 px-4 py-3 text-sm text-white/72">
                {highlight}
              </div>
            ))}
          </div>
        </div>

        <div className="panel p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] border border-white/10 bg-white/6 p-5">
              <div className="text-sm uppercase tracking-[0.22em] text-white/45">How it feels</div>
              <div className="mt-3 text-2xl font-semibold text-white">Like having a personal frontend engineer inside every tab.</div>
            </div>
            <div className="rounded-[24px] border border-cyan-300/18 bg-cyan-300/10 p-5">
              <div className="text-sm uppercase tracking-[0.22em] text-cyan-50/70">Why it sticks</div>
              <div className="mt-3 text-2xl font-semibold text-white">Your custom web gets better every day, then impossible to leave.</div>
            </div>
          </div>

          <div className="mt-5 rounded-[24px] border border-white/8 bg-slate-950/60 p-5">
            <div className="text-sm uppercase tracking-[0.22em] text-white/45">Launch path</div>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <div className="rounded-[20px] bg-white/5 p-4">
                <div className="text-xs uppercase tracking-[0.22em] text-white/45">1</div>
                <div className="mt-2 font-semibold text-white">Generate</div>
                <div className="mt-2 text-sm text-white/62">Describe the change in plain English.</div>
              </div>
              <div className="rounded-[20px] bg-white/5 p-4">
                <div className="text-xs uppercase tracking-[0.22em] text-white/45">2</div>
                <div className="mt-2 font-semibold text-white">Preview</div>
                <div className="mt-2 text-sm text-white/62">Watch the page update live with one-click undo.</div>
              </div>
              <div className="rounded-[20px] bg-white/5 p-4">
                <div className="text-xs uppercase tracking-[0.22em] text-white/45">3</div>
                <div className="mt-2 font-semibold text-white">Save</div>
                <div className="mt-2 text-sm text-white/62">Turn a good preview into a repeatable rule or team recipe.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-wrap py-14">
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="eyebrow">Pricing</div>
            <h2 className="mt-4 text-4xl font-semibold text-white">Free to start, obvious to upgrade.</h2>
          </div>
          <p className="max-w-xl text-sm text-white/62">
            Individuals get instant value locally. Pro unlocks sync and history. Teams standardize the best browser workflows across the org.
          </p>
        </div>

        <PricingCards />
      </section>

      <section className="section-wrap grid gap-6 py-14 lg:grid-cols-[0.88fr_1.12fr]">
        <div className="card">
          <div className="eyebrow">Recipe Wall</div>
          <h2 className="mt-4 text-4xl font-semibold text-white">The best growth loop is visible customization.</h2>
          <p className="mt-4 text-white/68">
            Layermint works when people can show the before-and-after, copy the recipe, and imagine their own version immediately.
          </p>
          <div className="mt-8 space-y-4">
            {flywheel.map((step, index) => (
              <div key={step} className="flex gap-4 rounded-[22px] border border-white/8 bg-white/[0.04] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-300/14 font-semibold text-cyan-100">
                  {index + 1}
                </div>
                <div className="text-sm text-white/68">{step}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {recipeExamples.map((recipe) => (
            <div key={recipe.title} className="card">
              <div className="text-sm uppercase tracking-[0.22em] text-cyan-100/60">Use case</div>
              <h3 className="mt-4 text-2xl font-semibold text-white">{recipe.title}</h3>
              <p className="mt-4 text-sm text-white/66">{recipe.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-wrap py-14">
        <div className="panel overflow-hidden p-7 md:p-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-center">
            <div>
              <div className="eyebrow">Why Teams Buy</div>
              <h2 className="mt-4 max-w-3xl text-4xl font-semibold text-white md:text-5xl">
                The moment one person fixes Slack or Jira live, the rest of the org starts asking for the same layer.
              </h2>
              <p className="mt-5 max-w-2xl text-white/68">
                That is why the extension is the wedge and the team dashboard is the expansion. Individuals prove the value; shared policies make it budget-worthy.
              </p>
            </div>

            <div className="grid gap-4">
              {closingStats.map((item) => (
                <div key={item.title} className="rounded-[24px] border border-white/8 bg-slate-950/55 p-5">
                  <div className="text-lg font-semibold text-white">{item.title}</div>
                  <p className="mt-3 text-sm text-white/66">{item.body}</p>
                </div>
              ))}
              <div className="rounded-[24px] border border-cyan-300/18 bg-cyan-300/10 p-5">
                <div className="text-sm uppercase tracking-[0.22em] text-cyan-100/70">Next move</div>
                <div className="mt-3 text-2xl font-semibold text-white">Ship the extension, then let the recipe library pull the rest of the product into place.</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

