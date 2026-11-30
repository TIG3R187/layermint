import {
  sanitizeDocument,
  uid,
  type Mode,
  type Project,
} from "@layermint/core";

export const sampleHtml = `<div class="sample-page">
  <header class="sample-header"><a class="wordmark">fieldnotes<span>®</span></a><nav><a>The journal</a><a>Our story</a><a class="nav-pill">Get in touch</a></nav></header>
  <main>
    <section class="sample-hero"><div class="hero-copy"><p class="sample-eyebrow">A SMALL JOURNAL FOR CURIOUS PEOPLE</p><h1>A little less noise.<br>A little more <em>noticing.</em></h1><p class="sample-intro">Good ideas grow in the quiet moments. A collection of thoughts on design, everyday rituals, and paying attention.</p><a class="sample-button">Explore the journal <span>↗</span></a><div class="issue-label"><span class="tiny-sun">✳</span> INDEPENDENT THOUGHTS. FRESH EVERY WEEK.</div></div><div class="hero-art" aria-label="Abstract botanical illustration"><div class="art-label">GROW AT YOUR OWN PACE</div><div class="flower"><i></i><i></i><i></i><i></i><b></b></div><div class="art-bottom"><span>Fig. 01 — The everyday</span><span>EST. 2026</span></div></div></section>
    <section class="sample-journal"><div class="journal-heading"><h2>Worth a moment.</h2><span>THE LATEST FIELDNOTES</span></div><div class="sample-cards"><article><div class="card-art art-one"><span>01</span><i></i></div><p class="sample-category">DESIGN · 5 MIN READ</p><h3>The beauty of leaving a little space</h3><p>Sometimes the most useful thing you can add is room to breathe.</p></article><article><div class="card-art art-two"><span>02</span><i></i></div><p class="sample-category">EVERYDAY · 3 MIN READ</p><h3>Small rituals, better mornings</h3><p>A slower start can change the shape of your whole day.</p></article><article><div class="card-art art-three"><span>03</span><i></i></div><p class="sample-category">IDEAS · 4 MIN READ</p><h3>Stay curious. Take the long way.</h3><p>Following a question is a perfectly good place to begin.</p></article></div></section>
  </main><footer class="sample-footer"><span>Made with intention. Read at your own pace.</span><span>fieldnotes © 2026</span></footer></div>`;

export const sampleCss = `
body{background:#f5f7f2;color:#24372d;font-family:Arial,sans-serif;font-size:14px}
.sample-page{max-width:1200px;margin:0 auto;padding:0 44px}
.sample-header{height:84px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #dce2d8}
.wordmark{font-size:26px;font-weight:800;letter-spacing:-1.5px}.wordmark span{font-size:12px;vertical-align:top;margin-left:3px}
.sample-header nav{display:flex;align-items:center;gap:24px;font-size:11px}.nav-pill{border:1px solid #cbd5c9;padding:10px 16px;border-radius:30px}
.sample-hero{display:grid;grid-template-columns:1.2fr 1fr;gap:38px;padding:52px 0 48px;align-items:center}
.sample-eyebrow{font-size:9px;letter-spacing:1.8px;font-weight:700;margin:0 0 22px;color:#647767}
h1{font-size:48px;line-height:1.06;font-weight:500;letter-spacing:-2.3px;margin:0 0 22px}h1 em{font-family:Georgia,serif;font-weight:400;color:#527d46}
.sample-intro{font-size:13px;line-height:1.7;max-width:310px;color:#627165;margin:0 0 24px}
.sample-button{display:inline-flex;gap:24px;background:#263f2e;color:white;border-radius:5px;padding:14px 18px;font-size:11px;font-weight:600}
.issue-label{display:flex;align-items:center;gap:8px;font-size:7px;letter-spacing:1px;margin-top:30px;color:#6e7d6d}.tiny-sun{font-size:20px;color:#69874c}
.hero-art{height:320px;background:#d9e7b9;border-radius:100px 100px 8px 8px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center}
.art-label{position:absolute;top:30px;font-size:8px;letter-spacing:2px;color:#4f6a37}.art-bottom{position:absolute;bottom:19px;left:20px;right:20px;display:flex;justify-content:space-between;font-size:7px;color:#5d7346}
.flower{width:160px;height:160px;position:relative;transform:rotate(-15deg)}.flower i{position:absolute;background:#ee7951;width:100px;height:100px;border-radius:50%;left:30px;top:0}.flower i:nth-child(2){top:60px}.flower i:nth-child(3){left:0;top:30px}.flower i:nth-child(4){left:60px;top:30px}.flower b{position:absolute;width:49px;height:49px;left:56px;top:55px;background:#e8b644;border-radius:50%;border:6px solid #d3633f}
.sample-journal{border-top:1px solid #dce2d8;padding-top:28px}.journal-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}.journal-heading h2{font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0}.journal-heading>span{font-size:8px;letter-spacing:1.1px;color:#70806d}
.sample-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.card-art{height:110px;border-radius:5px;position:relative;overflow:hidden}.card-art>span{position:absolute;top:12px;left:14px;font-size:10px;opacity:.6}.art-one{background:#dce4d8}.art-two{background:#f0d2bd}.art-three{background:#d6dded}.card-art i{display:block;width:90px;height:90px;background:#8fa67e;border-radius:50% 50% 0 0;margin:35px auto 0;transform:rotate(-25deg)}.art-two i{background:#b57c53;border-radius:50%;width:60px;height:60px;box-shadow:30px 25px 0 #e9a779}.art-three i{background:#879cb6;border-radius:4px;transform:rotate(30deg);height:70px}
.sample-category{font-size:7px;letter-spacing:1px;color:#6f7f68;margin:17px 0 8px}.sample-cards h3{font-family:Georgia,serif;font-size:18px;font-weight:400;line-height:1.3;margin:0 0 8px}.sample-cards article>p:last-child{font-size:11px;line-height:1.6;color:#71806f;margin:0}
.sample-footer{margin-top:36px;padding:24px 0;border-top:1px solid #dce2d8;display:flex;justify-content:space-between;color:#7b8774;font-size:8px}
@media(max-width:600px){.sample-page{padding:0 22px}.sample-header nav a:not(.nav-pill){display:none}.sample-hero{grid-template-columns:1fr;gap:28px;padding:32px 0}h1{font-size:42px}.hero-art{height:260px}.sample-cards{grid-template-columns:1fr}.card-art{height:150px}.journal-heading>span{display:none}.sample-footer{gap:16px}}
`;

export function newProject(name = "Fieldnotes / a fresh perspective"): Project {
  const clean = sanitizeDocument(sampleHtml, sampleCss);
  return {
    id: uid(),
    name,
    html: clean.html,
    baseCss: clean.css,
    versions: [],
    cursor: -1,
    updatedAt: new Date().toISOString(),
  };
}

export type Recipe = {
  id: string;
  title: string;
  detail: string;
  instruction: string;
  explanation: string;
  code: (selector: string) => string;
};
export const recipes: Record<Mode, Recipe[]> = {
  redesign: [
    {
      id: "editorial",
      title: "Give it an editorial feel",
      detail: "Expressive type. A little more character.",
      instruction:
        "Give this page an editorial look with expressive serif headings",
      explanation:
        "Georgia gives headings an editorial character. A generous line-height and lighter background keep the page feeling open. The selected element receives the same typography treatment when you pick a specific target.",
      code: (s) =>
        `${s}{background:#fafbf8;color:#20392c;line-height:1.7}${s} h1,${s} h2,${s} h3{font-family:Georgia,serif;font-weight:400;letter-spacing:-.04em}${s} h1{font-size:clamp(38px,5vw,64px)}${s} .sample-button{border-radius:40px;background:#315c3a}${s} .hero-art{background:#d9efc0;border-radius:160px 160px 10px 10px}`,
    },
    {
      id: "dark",
      title: "Try a midnight palette",
      detail: "Deep greens meet warm, readable whites.",
      instruction: "Create a dark green palette with high-contrast text",
      explanation:
        "The canvas uses a deep green surface with light text. Descendant text colours are reset so small labels stay visible. This is a visual preset, not a certified accessibility audit.",
      code: (s) =>
        `${s}{background:#14261e;color:#ecf4e6}${s} p,${s} h1,${s} h2,${s} h3,${s} a,${s} span{color:inherit}${s} .sample-intro,${s} .sample-category,${s} .sample-eyebrow{color:#b8cbb5}${s} .sample-button{background:#c5ef97;color:#1a2b1d}${s} .hero-art{background:#334e38}${s} .sample-header,${s} .sample-journal,${s} .sample-footer{border-color:#45614b}`,
    },
    {
      id: "space",
      title: "Make room to breathe",
      detail: "More padding, softer edges, calmer rhythm.",
      instruction: "Increase spacing and soften the corners",
      explanation:
        "Padding creates room inside the target; gap creates room between grid items. Rounded corners soften the illustration and card surfaces without changing the HTML.",
      code: (s) =>
        `${s}{padding:24px;line-height:1.7}${s} .sample-hero{gap:54px;padding-top:64px;padding-bottom:64px}${s} .sample-cards{gap:28px}${s} .card-art,${s} .hero-art{border-radius:18px}${s} .sample-intro{font-size:16px}`,
    },
  ],
  readability: [
    {
      id: "reading",
      title: "Comfortable reading",
      detail: "Larger text with a more generous rhythm.",
      instruction: "Make the text bigger and easier to read",
      explanation:
        "A 1.75 line-height and a 65-character measure reduce cramped lines. Paragraph and label sizes increase; always check your actual content and audience before claiming accessibility compliance.",
      code: (s) =>
        `${s}{font-size:18px;line-height:1.75}${s} p{font-size:16px;line-height:1.75;max-width:65ch}${s} .sample-intro{font-size:17px;max-width:42ch}${s} .sample-eyebrow,${s} .sample-category,${s} .journal-heading>span,${s} .issue-label,${s} .sample-footer{font-size:12px;letter-spacing:.04em}${s} .sample-header nav,${s} .sample-button{font-size:14px}`,
    },
    {
      id: "focus",
      title: "A quieter page",
      detail: "Let the words take the lead.",
      instruction: "Hide decorative artwork to focus on reading",
      explanation:
        "The decorative illustration and card artwork are hidden with display:none. The hero collapses to a single column, leaving the document content intact and fully reversible.",
      code: (s) =>
        `${s} .hero-art,${s} .card-art,${s} .issue-label{display:none}${s} .sample-hero{grid-template-columns:1fr}${s} .hero-copy{max-width:720px}${s} .sample-intro{max-width:60ch;font-size:18px;line-height:1.8}${s} .sample-cards{gap:36px}`,
    },
    {
      id: "contrast",
      title: "Stronger text contrast",
      detail: "Clear text on a bright, quiet surface.",
      instruction: "Use darker text and clearer visual separation",
      explanation:
        "Near-black text replaces muted colours on a white surface. Decorative art keeps its own palette. Contrast still depends on each foreground/background combination; this preset is not an automated WCAG assessment.",
      code: (s) =>
        `${s}{background:#fff;color:#17291d}${s} p,${s} h1,${s} h2,${s} h3,${s} .sample-header,${s} .sample-footer,${s} .journal-heading>span{color:#17291d}${s} .sample-button{background:#17291d;color:#fff}${s} .sample-header,${s} .sample-journal,${s} .sample-footer{border-color:#9cab9b}`,
    },
  ],
  learn: [
    {
      id: "type",
      title: "Explore fluid typography",
      detail: "One heading. Every screen size.",
      instruction: "Show how clamp makes typography responsive",
      explanation:
        "clamp(36px, 5vw, 64px) sets a minimum, a viewport-based preferred size, and a maximum. Resize the canvas to watch the heading grow without a media query.",
      code: (s) =>
        `${s} h1{font-size:clamp(36px,5vw,64px);line-height:1.08;letter-spacing:-.04em}${s}{line-height:1.6}`,
    },
    {
      id: "grid",
      title: "Understand responsive grids",
      detail: "Three columns that know when to stack.",
      instruction: "Show a responsive auto-fitting card grid",
      explanation:
        "repeat(auto-fit, minmax(min(100%, 200px), 1fr)) creates as many columns as fit. min(100%, 200px) prevents a card from overflowing narrow screens. Try mobile and desktop previews.",
      code: (s) =>
        `${s} .sample-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:24px}`,
    },
    {
      id: "radius",
      title: "Shape with border-radius",
      detail: "Turn a rectangle into something organic.",
      instruction: "Show how border-radius changes the illustration",
      explanation:
        "Each border-radius value controls a corner. A large top-left value and small opposing corners create an organic frame while overflow:hidden clips the artwork inside.",
      code: (s) =>
        `${s} .hero-art{border-radius:160px 24px 160px 24px;overflow:hidden;background:#d6edb7}${s} .card-art{border-radius:32px 6px 32px 6px}`,
    },
  ],
};

export const modeCopy: Record<
  Mode,
  { title: string; subtitle: string; prompt: string }
> = {
  redesign: {
    title: "A fresh perspective.",
    subtitle: "Your page. A new possibility.",
    prompt: "What would you like to change?",
  },
  readability: {
    title: "A little easier on the eyes.",
    subtitle: "Make space for what matters.",
    prompt: "How could this read better?",
  },
  learn: {
    title: "See the why behind the style.",
    subtitle: "Make a change. Learn the CSS.",
    prompt: "What would you like to explore?",
  },
};
