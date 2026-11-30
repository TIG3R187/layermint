import DOMPurify from "dompurify";
import { validateCss } from "./css.mjs";
export { validateCss, inspectCss } from "./css.mjs";

export type Mode = "redesign" | "readability" | "learn";
export type Version = {
  id: string;
  label: string;
  css: string;
  explanation: string;
  createdAt: string;
  source: "demo" | "manual" | "ai";
};
export type Project = {
  id: string;
  name: string;
  html: string;
  baseCss: string;
  versions: Version[];
  cursor: number;
  updatedAt: string;
};
export type Selection = {
  id: string;
  tag: string;
  selector: string;
  text: string;
  structure: string;
};
export const STORAGE_KEY = "layermint.library.v1";
export const MAX_PROJECTS = 8;
export const uid = () => crypto.randomUUID();

const tags = [
  "main",
  "article",
  "section",
  "div",
  "span",
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "footer",
  "nav",
  "aside",
  "a",
  "button",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "b",
  "i",
  "small",
  "blockquote",
  "figure",
  "figcaption",
  "hr",
  "br",
  "pre",
  "code",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "details",
  "summary",
  "time",
  "style",
];

export function sanitizeDocument(input: string, extraCss = "") {
  if (input.length > 150000)
    throw new Error("Import an HTML document under 150 KB.");
  // DOMPurify builds an inert fragment. Resource attributes and active elements never reach the live DOM.
  const fragment = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: tags,
    ALLOWED_ATTR: [
      "id",
      "class",
      "style",
      "title",
      "aria-label",
      "role",
      "colspan",
      "rowspan",
    ],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: [
      "script",
      "iframe",
      "object",
      "embed",
      "form",
      "input",
      "textarea",
      "select",
      "link",
      "meta",
      "base",
      "svg",
      "math",
      "template",
    ],
    SANITIZE_DOM: true,
  });
  const cssParts: string[] = [];
  let removedCss = 0;
  fragment.querySelectorAll("style").forEach((style) => {
    try {
      cssParts.push(validateCss(style.textContent || ""));
    } catch {
      removedCss++;
    }
    style.remove();
  });
  fragment.querySelectorAll("*").forEach((element, index) => {
    const id = `node-${index}`;
    const inline = element.getAttribute("style");
    element.removeAttribute("style");
    element.setAttribute("data-lm-id", id);
    if (inline) {
      try {
        cssParts.push(validateCss(`[data-lm-id="${id}"]{${inline}}`));
      } catch {
        removedCss++;
      }
    }
    if (element.tagName === "BUTTON") element.setAttribute("type", "button");
  });
  if (extraCss.trim()) cssParts.push(validateCss(extraCss));
  const container = document.createElement("div");
  container.append(fragment);
  if (
    !container.textContent?.trim() &&
    !container.querySelector("div,section,main")
  )
    throw new Error(
      "This file has no supported page content. Import HTML, not JavaScript or a URL.",
    );
  return { html: container.innerHTML, css: cssParts.join("\n"), removedCss };
}

export function currentCss(project: Project) {
  return project.cursor < 0
    ? project.baseCss
    : project.versions[project.cursor].css;
}

export function addVersion(
  project: Project,
  patch: string,
  label: string,
  explanation: string,
  source: Version["source"],
): Project {
  const css = validateCss(`${currentCss(project)}\n${patch}`);
  const version: Version = {
    id: uid(),
    css,
    label: label.slice(0, 100),
    explanation: explanation.slice(0, 1200),
    createdAt: new Date().toISOString(),
    source,
  };
  const versions = [...project.versions.slice(0, project.cursor + 1), version];
  // Keep a usable baseline when trimming old snapshots.
  const dropped = Math.max(0, versions.length - 30);
  return {
    ...project,
    baseCss: dropped ? versions[dropped - 1].css : project.baseCss,
    versions: versions.slice(dropped),
    cursor: Math.min(versions.length, 30) - 1,
    updatedAt: version.createdAt,
  };
}

export function decodeProject(input: unknown): Project {
  if (!input || typeof input !== "object")
    throw new Error("Invalid project file.");
  const p = input as Project;
  if (
    typeof p.name !== "string" ||
    typeof p.html !== "string" ||
    typeof p.baseCss !== "string" ||
    !Array.isArray(p.versions) ||
    p.versions.length > 30
  )
    throw new Error("Unsupported project format.");
  const clean = sanitizeDocument(p.html, p.baseCss);
  const versions = p.versions.map((v) => {
    if (
      !v ||
      typeof v.css !== "string" ||
      typeof v.label !== "string" ||
      typeof v.explanation !== "string" ||
      !["demo", "manual", "ai"].includes(v.source)
    )
      throw new Error("Invalid version in project.");
    return {
      id: typeof v.id === "string" ? v.id.slice(0, 80) : uid(),
      label: v.label.slice(0, 100),
      explanation: v.explanation.slice(0, 1200),
      css: validateCss(v.css),
      createdAt:
        typeof v.createdAt === "string"
          ? v.createdAt
          : new Date().toISOString(),
      source: v.source,
    };
  });
  const cursor = Number.isInteger(p.cursor) ? p.cursor : -1;
  return {
    id: typeof p.id === "string" ? p.id.slice(0, 80) : uid(),
    name: p.name.slice(0, 80),
    html: clean.html,
    baseCss: clean.css,
    versions,
    cursor: Math.max(-1, Math.min(cursor, versions.length - 1)),
    updatedAt:
      typeof p.updatedAt === "string" ? p.updatedAt : new Date().toISOString(),
  };
}

export function readLibrary(raw: string | null): {
  projects: Project[];
  activeId: string | null;
} {
  if (!raw) return { projects: [], activeId: null };
  if (raw.length > 3500000)
    throw new Error(
      "Saved library is too large. Export and clear older projects.",
    );
  const data = JSON.parse(raw);
  if (
    data.schema !== 1 ||
    !Array.isArray(data.projects) ||
    data.projects.length > MAX_PROJECTS
  )
    throw new Error("Saved library format is unsupported.");
  return {
    projects: data.projects.map(decodeProject),
    activeId: typeof data.activeId === "string" ? data.activeId : null,
  };
}

export function redactText(text: string) {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email removed]")
    .replace(/\b(?:sk-|eyJ)[A-Za-z0-9_.-]{12,}\b/g, "[token removed]")
    .replace(/\b\d[\d ()+-]{8,}\d\b/g, "[number removed]")
    .slice(0, 1600);
}

export function buildContext(html: string, selection?: Selection | null) {
  const container = document.createElement("div");
  container.innerHTML = html; // Only normalized, sanitized project HTML enters this function.
  const target = selection
    ? Array.from(container.querySelectorAll("[data-lm-id]")).find(
        (el) => el.getAttribute("data-lm-id") === selection.id,
      )
    : container;
  if (!target) throw new Error("Select an element from the current preview.");
  const clone = target.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("pre,code").forEach((el) => {
    el.textContent = "[code omitted]";
  });
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  while (walker.nextNode())
    walker.currentNode.textContent = redactText(
      walker.currentNode.textContent || "",
    ).slice(0, 100);
  return {
    selector: selection?.selector || "body",
    structure: redactText(clone.outerHTML).slice(0, 12000),
  };
}

function escapeCss(css: string) {
  return css.replace(/</g, "\\3c ");
}
export function exportHtml(project: Project) {
  const title = project.name.replace(/[<>&"']/g, "");
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${title}</title><link rel="stylesheet" href="styles.css"></head><body>${project.html}</body></html>`;
}
export function standaloneHtml(project: Project) {
  return exportHtml(project).replace(
    '<link rel="stylesheet" href="styles.css">',
    `<style>${escapeCss(currentCss(project))}</style>`,
  );
}

export function frameDocument(
  html: string,
  css: string,
  token: string,
  selectable: boolean,
) {
  const bridge = `const token=${JSON.stringify(token)};let last;document.addEventListener('click',e=>{e.preventDefault();if(!${selectable})return;const el=e.target.closest('[data-lm-id]');if(!el)return;if(last)last.removeAttribute('data-lm-selected');el.setAttribute('data-lm-selected','');last=el;parent.postMessage({type:'layermint:select',token,id:el.getAttribute('data-lm-id')},'*');},true);document.addEventListener('submit',e=>e.preventDefault(),true);`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${token}'; base-uri 'none'; form-action 'none'; navigate-to 'none'"><style>body{margin:0}*{box-sizing:border-box}${escapeCss(validateCss(css))}\n[data-lm-selected]{outline:2px solid #5fa425!important;outline-offset:3px!important}${selectable ? "[data-lm-id]:hover{cursor:crosshair}" : ""}</style></head><body>${html}<script nonce="${token}">${bridge}</script></body></html>`;
}
