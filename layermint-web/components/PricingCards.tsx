import Link from 'next/link';
import { pricingPlans } from '../lib/site-data';

function isExternalHref(href: string) {
  return /^(https?:\/\/|mailto:|tel:)/i.test(href);
}

export default function PricingCards({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid gap-5 ${compact ? 'md:grid-cols-2 2xl:grid-cols-3' : 'md:grid-cols-2 xl:grid-cols-3'}`}>
      {pricingPlans.map((plan, index) => (
        <div
          key={plan.name}
          className={`card relative min-w-0 overflow-hidden ${
            !compact && index === pricingPlans.length - 1 ? 'md:col-span-2 xl:col-span-1' : ''
          } ${compact && index === pricingPlans.length - 1 ? 'md:col-span-2 2xl:col-span-1' : ''} ${
            plan.featured ? 'border-cyan-300/28 bg-cyan-300/10' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 text-sm uppercase tracking-[0.24em] text-white/45">{plan.caption}</div>
            {plan.featured ? (
              <div className="shrink-0 rounded-full bg-cyan-300/18 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100">
                Recommended
              </div>
            ) : null}
          </div>

          <div className="mt-5 text-2xl font-semibold text-white sm:text-3xl">{plan.name}</div>
          <div className="mt-2 text-3xl font-semibold leading-none text-white sm:text-4xl">{plan.price}</div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-white/64">{plan.description}</p>

          <div className="mt-6 space-y-3">
            {plan.bullets.map((bullet) => (
              <div key={bullet} className="flex min-w-0 items-start gap-3 text-sm leading-7 text-white/72">
                <span className="mt-1 h-2 w-2 rounded-full bg-cyan-300" />
                <span className="min-w-0">{bullet}</span>
              </div>
            ))}
          </div>

          {isExternalHref(plan.href) ? (
            <a
              href={plan.href}
              className={`mt-7 inline-flex ${plan.featured ? 'btn-primary' : 'btn-secondary'}`}
              target={plan.href.startsWith('http') ? '_blank' : undefined}
              rel={plan.href.startsWith('http') ? 'noreferrer' : undefined}
            >
              {plan.cta}
            </a>
          ) : (
            <Link href={plan.href} className={`mt-7 inline-flex ${plan.featured ? 'btn-primary' : 'btn-secondary'}`}>
              {plan.cta}
            </Link>
          )}

          {plan.secondaryCta && plan.secondaryHref ? (
            <a
              href={plan.secondaryHref}
              className="mt-3 inline-flex text-sm font-medium text-cyan-100/72 transition hover:text-cyan-100"
              target={plan.secondaryHref.startsWith('http') ? '_blank' : undefined}
              rel={plan.secondaryHref.startsWith('http') ? 'noreferrer' : undefined}
            >
              {plan.secondaryCta}
            </a>
          ) : null}
        </div>
      ))}
    </div>
  );
}
