import { describe, expect, it } from "vitest";
import {
  addVersion,
  buildContext,
  currentCss,
  decodeProject,
  exportHtml,
  frameDocument,
  readLibrary,
  sanitizeDocument,
  standaloneHtml,
  validateCss,
} from "../packages/core/src/index";
import { newProject, recipes, sampleCss } from "../layermint-web/src/data";

describe("the import and preview boundary", () => {
  it("removes active markup, resource requests, forms, spoofed IDs, and event handlers", () => {
    const clean = sanitizeDocument(
      '<script>alert(1)</script><iframe src="https://example.com"></iframe><img src=x onerror="alert(1)"><form><input value="private"></form><h1 data-lm-id="spoof" onclick="alert(1)">Hello</h1><a href="javascript:alert(1)">link</a>',
    );
    expect(clean.html).not.toMatch(
      /script|iframe|onclick|onerror|value=|href=|src=|spoof/,
    );
    expect(clean.html).toContain('data-lm-id="node-0"');
    expect(clean.html).toContain("Hello");
  });
  it("extracts supported inline styles and removes unsafe embedded styles", () => {
    const clean = sanitizeDocument(
      '<div><style>@import "https://evil.test/";</style><p style="font-size:20px">Hello</p></div>',
    );
    expect(clean.html).not.toContain("style=");
    expect(clean.css).toContain("font-size:20px");
    expect(clean.css).not.toContain("evil");
    expect(clean.removedCss).toBe(1);
  });
  it.each([
    "a{background:url(https://evil.test)}",
    '@import "https://evil.test";',
    "a{background:u\\72l(x)}",
    "a{width:expression(alert(1))}",
    "a{behavior:url(x)}",
    'input[value^="secret"]{color:red}',
    "@font-face{font-family:x;src:local(x)}",
    'a{background:image-set("https://evil.test/a" 1x)}',
    "a{color:red",
    "a{color:red}</style><script>alert(1)</script>",
  ])("rejects unsupported CSS: %s", (css) => {
    expect(() => validateCss(css)).toThrow();
  });
  it("accepts the complete demo and responsive recipes", () => {
    expect(() => validateCss(sampleCss)).not.toThrow();
    Object.values(recipes)
      .flat()
      .forEach((recipe) =>
        expect(() => validateCss(recipe.code("body"))).not.toThrow(),
      );
  });
  it("supports custom properties without allowing hidden resource URLs", () => {
    expect(
      validateCss(":root{--accent:#315c3a}h1{color:var(--accent)}"),
    ).toContain("var(--accent)");
    expect(() =>
      validateCss(":root{--image:url(https://evil.test)}"),
    ).toThrow();
  });
  it("uses a sandbox CSP and only a nonce-authorized selection bridge", () => {
    const clean = sanitizeDocument("<h1>Hello</h1>");
    const html = frameDocument(clean.html, "h1{color:green}", "abc123", true);
    expect(html).toContain("default-src 'none'");
    expect(html).toContain("script-src 'nonce-abc123'");
    expect(html).toContain('nonce="abc123"');
    expect(html).not.toContain("allow-same-origin");
  });
});

describe("local projects and AI context", () => {
  it("builds reversible snapshots and branches from the selected version", () => {
    const original = newProject();
    const first = addVersion(
      original,
      "h1{color:green}",
      "Green",
      "A green heading",
      "manual",
    );
    const second = addVersion(
      first,
      "p{line-height:1.8}",
      "Space",
      "More spacing",
      "demo",
    );
    expect(currentCss({ ...second, cursor: -1 })).toBe(original.baseCss);
    expect(currentCss({ ...second, cursor: 0 })).toBe(first.versions[0].css);
    const branch = addVersion(
      { ...second, cursor: 0 },
      "h1{color:red}",
      "Red",
      "New branch",
      "manual",
    );
    expect(branch.versions).toHaveLength(2);
    expect(branch.versions[1].label).toBe("Red");
  });
  it("retains a usable baseline when the snapshot limit is reached", () => {
    let p = newProject();
    for (let i = 0; i < 32; i++)
      p = addVersion(
        p,
        `h1{font-size:${i + 20}px}`,
        String(i),
        "Change",
        "manual",
      );
    expect(p.versions).toHaveLength(30);
    expect(p.cursor).toBe(29);
    expect(p.baseCss).toContain("font-size:21px");
  });
  it("round-trips a complete backup and rejects malformed storage", () => {
    const project = addVersion(
      newProject(),
      "p{color:green}",
      "Green",
      "Readable text",
      "demo",
    );
    const library = readLibrary(
      JSON.stringify({ schema: 1, activeId: project.id, projects: [project] }),
    );
    expect(library.projects[0].versions[0].css).toBe(project.versions[0].css);
    expect(library.projects[0].html).toBe(project.html);
    expect(() => readLibrary("{")).toThrow();
    expect(() => readLibrary('{"schema":2,"projects":[]}')).toThrow();
    expect(() =>
      decodeProject({
        name: "bad",
        html: "<h1>Hello</h1>",
        baseCss: "a{background:url(x)}",
        versions: [],
      }),
    ).toThrow();
  });
  it("limits context to the selected element and redacts likely private text", () => {
    const clean = sanitizeDocument(
      "<main><h1>Visible</h1><p>hello@example.com sk-abcdefghijklmnop</p></main>",
    );
    const context = buildContext(clean.html, {
      id: "node-2",
      selector: '[data-lm-id="node-2"]',
      tag: "p",
      text: "",
      structure: "",
    });
    expect(context.structure).not.toContain("Visible");
    expect(context.structure).not.toContain("hello@example.com");
    expect(context.structure).not.toContain("sk-abcdefghijklmnop");
    expect(context.structure).toContain("[email removed]");
  });
  it("exports static documents without the editor runtime", () => {
    const p = newProject();
    expect(standaloneHtml(p)).toContain("<style>");
    expect(standaloneHtml(p)).not.toContain("<script");
    expect(exportHtml(p)).toContain('href="styles.css"');
    expect(standaloneHtml(p)).toContain(p.html);
  });
});
