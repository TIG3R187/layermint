import Link from 'next/link';

const launchSteps = [
  'Open a real site like Gmail, Slack, Notion, Jira, or https://example.com.',
  'Make sure the Layermint extension has site access for that page.',
  'Press Cmd/Ctrl + K to open the command bar.',
  'Type a prompt, preview the change, then apply and save it when it looks right.',
];

export default function OpenAppPage() {
  return (
    <div className="section-wrap pb-16 pt-8">
      <section className="panel p-6 sm:p-8 md:p-10">
        <div className="eyebrow">Extension Launcher</div>
        <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[0.95] text-white sm:text-5xl md:text-6xl">
          Layermint is extension-first. The app opens on the site you are actively using.
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-white/68 sm:text-lg">
          The dashboard manages rules, billing, and history. The actual customization surface lives in the browser
          extension, directly on top of the page you want to change.
        </p>
        <div className="mt-6 max-w-3xl rounded-[22px] border border-cyan-300/16 bg-cyan-300/8 px-5 py-4 text-sm leading-7 text-cyan-50/88">
          This page is intentionally a launcher guide, not the extension UI itself. A normal website cannot directly pop open a browser content-script surface, so <strong>Open App</strong> takes you to the correct launch steps instead.
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="card min-w-0">
            <div className="text-sm uppercase tracking-[0.22em] text-white/45">Launch flow</div>
            <div className="mt-5 space-y-4">
              {launchSteps.map((step, index) => (
                <div key={step} className="flex gap-4 rounded-[22px] border border-white/8 bg-white/[0.04] p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-300/14 font-semibold text-cyan-100">
                    {index + 1}
                  </div>
                  <div className="text-sm leading-7 text-white/74">{step}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="card">
              <div className="text-sm uppercase tracking-[0.22em] text-white/45">Good test target</div>
              <div className="mt-4 text-2xl font-semibold text-white">Use a normal web page first</div>
              <p className="mt-3 text-sm leading-7 text-white/66">
                Browser-internal pages like <code>about:blank</code>, <code>chrome://*</code>, and store pages are not
                valid launch targets. Start with a normal <code>http</code> or <code>https</code> page.
              </p>
              <a
                href="https://example.com"
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex btn-primary"
              >
                Open Test Page
              </a>
            </div>

            <div className="card">
              <div className="text-sm uppercase tracking-[0.22em] text-white/45">Control surfaces</div>
              <div className="mt-4 space-y-3 text-sm leading-7 text-white/68">
                <p>The extension is where you generate and preview website changes.</p>
                <p>The dashboard is where you manage billing, saved rules, shared recipes, and account state.</p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/dashboard" className="btn-secondary">
                  Open Dashboard
                </Link>
                <Link href="/pricing" className="btn-secondary">
                  View Plans
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

