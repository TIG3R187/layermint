import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  BookOpen,
  Braces,
  Check,
  CheckCheck,
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  FileCode2,
  FolderOpen,
  GitFork as Github,
  HelpCircle,
  History,
  Import,
  Layers,
  Leaf,
  Loader2,
  Maximize2,
  Monitor,
  MousePointer2,
  PanelRightClose,
  Plus,
  Redo2,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SplitSquareHorizontal,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import {
  addVersion,
  buildContext,
  currentCss,
  decodeProject,
  exportHtml,
  inspectCss,
  MAX_PROJECTS,
  readLibrary,
  sanitizeDocument,
  standaloneHtml,
  STORAGE_KEY,
  uid,
  validateCss,
  type Mode,
  type Project,
  type Selection,
  type Version,
} from "@layermint/core";
import { strToU8, zipSync } from "fflate";
import Preview from "./Preview";
import { modeCopy, newProject, recipes, type Recipe } from "./data";

const github = "https://github.com/TIG3R187/layermint";
type Proposal = {
  css: string;
  label: string;
  explanation: string;
  source: Version["source"];
};
type Modal = "import" | "library" | "settings" | "export" | null;
function initialState() {
  try {
    const saved = readLibrary(localStorage.getItem(STORAGE_KEY));
    return {
      projects: saved.projects.length ? saved.projects : [newProject()],
      activeId: saved.activeId,
      error: "",
    };
  } catch {
    return {
      projects: [newProject()],
      activeId: null,
      error:
        "Your saved library could not be opened. Export your current work before resetting local storage.",
    };
  }
}

function download(name: string, data: BlobPart, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [initial] = useState(initialState);
  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [activeId, setActiveId] = useState(
    initial.activeId || initial.projects[0].id,
  );
  const project = projects.find((p) => p.id === activeId) || projects[0];
  const [mode, setMode] = useState<Mode>("redesign");
  const [page, setPage] = useState(
    () => window.location.hash.slice(1) || "home",
  );
  const [modal, setModal] = useState<Modal>(null);
  const [storageError, setStorageError] = useState(initial.error);
  const [storageBlocked, setStorageBlocked] = useState(Boolean(initial.error));
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [device, setDevice] = useState<1040 | 768 | 390>(1040);
  const [compare, setCompare] = useState(false);
  const [inspector, setInspector] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<
    "changes" | "css" | "history"
  >("changes");
  const [prompt, setPrompt] = useState("");
  const [draftCss, setDraftCss] = useState("");
  const [endpoint, setEndpoint] = useState("http://127.0.0.1:8787/generate");
  const [ai, setAi] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importHtml, setImportHtml] = useState("");
  const [importCss, setImportCss] = useState("");
  const [importName, setImportName] = useState("Untitled exploration");
  const [replaceSource, setReplaceSource] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const aiAbort = useRef<AbortController | null>(null);
  const requestEpoch = useRef(0);
  const css = currentCss(project);
  const afterCss = proposal ? `${css}\n${proposal.css}` : css;
  const activeVersion =
    project.cursor >= 0 ? project.versions[project.cursor] : null;
  const context = buildContext(project.html, selection);

  useEffect(() => {
    const update = () => {
      setPage(window.location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("hashchange", update);
      aiAbort.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (storageBlocked) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ schema: 1, activeId: project.id, projects }),
      );
      setStorageError("");
    } catch {
      setStorageError(
        "Browser storage is full or unavailable. Your work is still in memory: export a project backup now.",
      );
    }
  }, [projects, project.id, storageBlocked]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModal(null);
        return;
      }
      if (event.key !== "Tab") return;
      const elements = Array.from(
        modalRef.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input,textarea,select,a[href]",
        ) || [],
      );
      const first = elements[0],
        last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", handle);
    return () => {
      window.removeEventListener("keydown", handle);
      previous?.focus();
    };
  }, [modal]);

  function updateProject(next: Project) {
    setProjects((list) => list.map((p) => (p.id === next.id ? next : p)));
  }
  function offerProposal(next: Proposal) {
    validateCss(`${css}\n${next.css}`);
    setProposal(next);
  }
  function cancelRequest() {
    requestEpoch.current++;
    aiAbort.current?.abort();
    setBusy(false);
  }
  function resetTransient() {
    cancelRequest();
    setProposal(null);
    setSelection(null);
    setDraftCss("");
    setError("");
  }
  function changeMode(next: Mode) {
    setMode(next);
    setPrompt("");
    if (next === "learn") {
      setInspector(true);
      setInspectorTab("css");
    }
  }
  const selectElement = useCallback((next: Selection) => {
    setSelection(next);
  }, []);

  function previewRecipe(recipe: Recipe) {
    cancelRequest();
    setError("");
    try {
      offerProposal({
        css: validateCss(recipe.code(selection?.selector || "body")),
        label: recipe.title,
        explanation: recipe.explanation,
        source: "demo",
      });
      setPrompt(recipe.instruction);
      setInspector(true);
      setInspectorTab(mode === "learn" ? "css" : "changes");
    } catch (e) {
      setError(message(e));
    }
  }
  function keepChange() {
    if (!proposal) return;
    try {
      updateProject(
        addVersion(
          project,
          proposal.css,
          proposal.label,
          proposal.explanation,
          proposal.source,
        ),
      );
      setProposal(null);
      setNotice("Change kept. Project saved on this device.");
    } catch (e) {
      setError(message(e));
    }
  }
  function moveHistory(delta: number) {
    resetTransient();
    updateProject({
      ...project,
      cursor: Math.max(
        -1,
        Math.min(project.versions.length - 1, project.cursor + delta),
      ),
      updatedAt: new Date().toISOString(),
    });
  }
  function previewManual() {
    try {
      const safe = validateCss(draftCss);
      if (!safe.trim()) throw new Error("Write a CSS rule before previewing.");
      cancelRequest();
      setError("");
      offerProposal({
        css: safe,
        label: "Custom CSS",
        explanation:
          "Your CSS is parsed and checked for unsupported syntax, resource URLs, and executable constructs before being applied inside the isolated preview.",
        source: "manual",
      });
    } catch (e) {
      setError(message(e));
    }
  }
  async function generate() {
    if (!prompt.trim()) {
      setError("Describe a change or choose a demo recipe below.");
      return;
    }
    if (!ai) {
      const candidates = Object.values(recipes).flat();
      const matched =
        candidates.find(
          (r) => r.instruction.toLowerCase() === prompt.trim().toLowerCase(),
        ) ||
        (/dark|midnight/i.test(prompt)
          ? recipes.redesign[1]
          : /font|text|readab|readi|bigger/i.test(prompt)
            ? recipes.readability[0]
            : /space|spacing|padding/i.test(prompt)
              ? recipes.redesign[2]
              : /grid|responsive/i.test(prompt)
                ? recipes.learn[1]
                : /editorial|serif/i.test(prompt)
                  ? recipes.redesign[0]
                  : null);
      if (matched) previewRecipe(matched);
      else
        setError(
          "The demo supports the listed recipes and typography, spacing, dark-mode, and grid requests. Connect the optional local AI server for other instructions.",
        );
      return;
    }
    if (!consent) {
      setError(
        "Review and allow sharing the sanitized context with your local AI server first.",
      );
      return;
    }
    const epoch = ++requestEpoch.current;
    const controller = new AbortController();
    aiAbort.current?.abort();
    aiAbort.current = controller;
    const timer = setTimeout(() => controller.abort(), 45000);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: prompt.trim(),
          mode,
          context,
          currentCss: css.slice(-16000),
        }),
        signal: controller.signal,
        credentials: "omit",
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(
          result.error || "The generator could not complete this change.",
        );
      if (epoch !== requestEpoch.current) return;
      if (
        typeof result.css !== "string" ||
        typeof result.explanation !== "string" ||
        !result.css.trim()
      )
        throw new Error("The generator returned an invalid CSS response.");
      offerProposal({
        css: validateCss(result.css),
        label: prompt.slice(0, 100),
        explanation: result.explanation.slice(0, 1200),
        source: "ai",
      });
      setInspector(true);
      setInspectorTab("changes");
    } catch (e) {
      if (epoch === requestEpoch.current)
        setError(
          e instanceof Error && e.name === "AbortError"
            ? "Generation stopped or timed out. Your saved work is unchanged."
            : message(e),
        );
    } finally {
      clearTimeout(timer);
      if (epoch === requestEpoch.current) setBusy(false);
    }
  }
  async function connectAi() {
    setError("");
    setBusy(true);
    try {
      const url = new URL(endpoint);
      if (
        !["localhost", "127.0.0.1"].includes(url.hostname) ||
        url.protocol !== "http:" ||
        url.pathname !== "/generate"
      )
        throw new Error(
          "Use your local server URL, for example http://127.0.0.1:8787/generate.",
        );
      const response = await fetch(new URL("/health", url), {
        signal: AbortSignal.timeout(5000),
        credentials: "omit",
      });
      const data = await response.json();
      if (
        !response.ok ||
        data.service !== "layermint-generator" ||
        !data.configured
      )
        throw new Error(
          "Start npm run dev:ai with ANTHROPIC_API_KEY configured. See the installation guide.",
        );
      setAi(true);
      setConsent(false);
      setModal(null);
      setNotice(
        "Local generator connected. Review context before your first request.",
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function openImport(edit = false) {
    resetTransient();
    setReplaceSource(edit);
    setImportName(edit ? project.name : "Untitled exploration");
    setImportHtml(edit ? project.html : "");
    setImportCss(edit ? css : "");
    setModal("import");
  }
  function importSource() {
    try {
      if (!replaceSource && projects.length >= MAX_PROJECTS)
        throw new Error(
          "Your library has 8 projects. Export and delete one before importing another.",
        );
      const clean = sanitizeDocument(importHtml, importCss);
      const next: Project = {
        id: replaceSource ? project.id : uid(),
        name: importName.trim().slice(0, 80) || "Untitled exploration",
        html: clean.html,
        baseCss: clean.css,
        versions: [],
        cursor: -1,
        updatedAt: new Date().toISOString(),
      };
      if (replaceSource) updateProject(next);
      else setProjects((list) => [...list, next]);
      setActiveId(next.id);
      resetTransient();
      setModal(null);
      window.location.hash = "studio";
      setNotice(
        `Page imported. Scripts, forms, and external resources are removed.${clean.removedCss ? ` ${clean.removedCss} unsupported style block(s) were removed.` : ""}`,
      );
    } catch (e) {
      setError(message(e));
    }
  }
  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 3500000)
        throw new Error(
          "Choose an HTML file under 150 KB or a project backup under 3.5 MB.",
        );
      const text = await file.text();
      if (/\.(json|layermint)$/i.test(file.name)) {
        if (projects.length >= MAX_PROJECTS)
          throw new Error(
            "Export and delete a project before importing another.",
          );
        const data = JSON.parse(text);
        if (data.schema !== 1) throw new Error("Unsupported backup version.");
        const next = { ...decodeProject(data.project), id: uid() };
        setProjects((list) => [...list, next]);
        setActiveId(next.id);
        resetTransient();
        setModal(null);
        window.location.hash = "studio";
        setNotice("Project and version history restored.");
      } else {
        setImportHtml(text);
        setImportName(file.name.replace(/\.[^.]+$/, ""));
        setReplaceSource(false);
        setModal("import");
      }
    } catch (e) {
      setError(message(e));
    }
    event.target.value = "";
  }
  function exportProject(format: "zip" | "html" | "json") {
    if (proposal) {
      setError("Keep or discard the preview before exporting.");
      return;
    }
    const name =
      project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 60) || "layermint-project";
    if (format === "html")
      download(`${name}.html`, standaloneHtml(project), "text/html");
    else if (format === "json")
      download(
        `${name}.layermint.json`,
        JSON.stringify({ schema: 1, project }, null, 2),
        "application/json",
      );
    else {
      const html = exportHtml(project).replace(
        "style-src 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
      );
      const zip = zipSync({
        "index.html": strToU8(html),
        "styles.css": strToU8(css),
        "project.layermint.json": strToU8(
          JSON.stringify({ schema: 1, project }, null, 2),
        ),
        "README.txt": strToU8(
          "Exported from LayerMint. Open index.html to view your sanitized static page. CSS is in styles.css. Import project.layermint.json back into LayerMint to restore the editable project and its versions. Scripts, forms, and remote assets are intentionally excluded.\n",
        ),
      });
      download(`${name}.zip`, new Uint8Array(zip).buffer, "application/zip");
    }
    setNotice("Export ready. Your files belong to you.");
    setModal(null);
  }
  function createDemo() {
    if (projects.length >= MAX_PROJECTS) {
      setError(
        "Your library has 8 projects. Export and delete one before creating another.",
      );
      return;
    }
    const next = newProject();
    setProjects((list) => [...list, next]);
    setActiveId(next.id);
    resetTransient();
    setModal(null);
    window.location.hash = "studio";
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <a className="brand" href="#home" aria-label="LayerMint home">
          <img src={`${import.meta.env.BASE_URL}mark.svg`} alt="" />
          <span>
            layer<span className="mint-word">mint</span>
            <span className="brand-dot">.</span>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <a className={page === "studio" ? "active" : ""} href="#studio">
            Workspace
          </a>
          <a className={page === "guide" ? "active" : ""} href="#guide">
            How it works
          </a>
          <a href={github} target="_blank" rel="noreferrer">
            <Github size={16} /> GitHub
          </a>
        </nav>
        <span className="open-source-tag">
          <span /> Open source. Yours to shape.
        </span>
      </header>
      {storageError && (
        <div className="storage-alert" role="alert">
          {storageError}{" "}
          {storageBlocked && (
            <button
              onClick={() => {
                if (
                  confirm(
                    "Reset the unreadable saved library on this browser? Export any work you need first.",
                  )
                ) {
                  setStorageBlocked(false);
                  setStorageError("");
                }
              }}
            >
              Reset saved library
            </button>
          )}
        </div>
      )}
      {page !== "studio" && page !== "guide" ? (
        <Home
          onMode={(next) => {
            changeMode(next);
            window.location.hash = "studio";
          }}
        />
      ) : page === "guide" ? (
        <Guide />
      ) : (
        <main id="main-content" className="studio">
          <div className="studio-heading">
            <div>
              <div className="eyebrow">
                <span className="tiny-mark">✳</span> YOUR CREATIVE WORKBENCH
              </div>
              <h1>{modeCopy[mode].title}</h1>
              <p>
                {modeCopy[mode].subtitle} Every change is yours to keep—or undo.
              </p>
            </div>
            <div className="heading-actions">
              <button
                className="button secondary"
                onClick={() => setModal("library")}
              >
                <FolderOpen size={16} /> My projects{" "}
                <span className="count">{projects.length}</span>
              </button>
              <button className="button light" onClick={() => openImport()}>
                <Upload size={16} /> Import a page
              </button>
            </div>
          </div>
          <div className="workbench">
            <div className="workbench-top">
              <div
                className="mode-tabs"
                role="tablist"
                aria-label="Workspace mode"
              >
                {(["redesign", "readability", "learn"] as Mode[]).map(
                  (item, index) => {
                    const Icon = [WandSparkles, Leaf, BookOpen][index];
                    return (
                      <button
                        key={item}
                        role="tab"
                        aria-selected={mode === item}
                        className={mode === item ? "selected" : ""}
                        onClick={() => changeMode(item)}
                      >
                        <Icon size={16} />
                        {["Redesign", "Readability", "Learn CSS"][index]}
                      </button>
                    );
                  },
                )}
              </div>
              <button
                className={`generator-chip ${ai ? "connected" : ""}`}
                onClick={() => {
                  setError("");
                  setModal("settings");
                }}
              >
                <span />
                {ai ? "Local AI connected" : "Demo mode"}
                <ChevronDown size={13} />
              </button>
            </div>
            <div
              className={`workbench-body ${inspector ? "" : "inspector-hidden"}`}
            >
              <aside className="prompt-panel" aria-label="Design controls">
                <div className="panel-label">
                  <Sparkles size={15} /> MAKE IT YOURS <span>01</span>
                </div>
                <h2>{modeCopy[mode].prompt}</h2>
                <div className="prompt-box">
                  <label className="sr-only" htmlFor="instruction">
                    Describe a change
                  </label>
                  <textarea
                    id="instruction"
                    value={prompt}
                    maxLength={600}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                      mode === "learn"
                        ? "Try “show me a responsive grid”…"
                        : "Try “make the text easier to read”…"
                    }
                  />
                  <div className="prompt-bottom">
                    <span>{prompt.length}/600</span>
                    <span>
                      {ai ? "YOUR LOCAL GENERATOR" : "BUILT-IN DEMO RECIPES"}
                    </span>
                  </div>
                </div>
                <button
                  className="button primary preview-button"
                  onClick={() => void generate()}
                  disabled={busy}
                >
                  {busy ? (
                    <Loader2 className="spin" size={17} />
                  ) : (
                    <WandSparkles size={17} />
                  )}
                  {busy ? "Working on your change…" : "Preview change"}
                </button>
                {busy && (
                  <button className="text-button" onClick={cancelRequest}>
                    Cancel generation
                  </button>
                )}
                {ai && (
                  <div className="consent-box">
                    <label>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />{" "}
                      Allow this page’s sanitized context to be sent to my local
                      server and Anthropic.
                    </label>
                    <details>
                      <summary>Review shared context</summary>
                      <pre>{JSON.stringify(context, null, 2)}</pre>
                      <p>
                        Your instruction and the current CSS are also sent.
                        Review imported content before sharing.
                      </p>
                    </details>
                  </div>
                )}
                <div className="section-divider">
                  <span>
                    {mode === "learn"
                      ? "A SMALL LESSON TO TRY"
                      : "A LITTLE INSPIRATION"}
                  </span>
                </div>
                <div className="recipe-list">
                  {recipes[mode].map((recipe, index) => (
                    <button
                      className="recipe"
                      key={recipe.id}
                      onClick={() => previewRecipe(recipe)}
                    >
                      <span className={`recipe-icon recipe-icon-${index}`}>
                        {index === 0 ? (
                          <Sparkles size={17} />
                        ) : index === 1 ? (
                          <Layers size={17} />
                        ) : (
                          <Maximize2 size={17} />
                        )}
                      </span>
                      <span>
                        <strong>{recipe.title}</strong>
                        <small>{recipe.detail}</small>
                      </span>
                      <Plus size={14} />
                    </button>
                  ))}
                </div>
                <div className="selection-box">
                  <div>
                    <MousePointer2 size={14} />
                    <strong>
                      {selection
                        ? "Selected element"
                        : "A little more specific?"}
                    </strong>
                    {selection && (
                      <button
                        aria-label="Clear selection"
                        className="icon-button"
                        onClick={() => setSelection(null)}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  {selection ? (
                    <>
                      <code>
                        {selection.tag} · {selection.id}
                      </code>
                      <p>{selection.text || "An element without text"}</p>
                    </>
                  ) : (
                    <p>
                      Click an element in the preview to target just that part
                      of your page.
                    </p>
                  )}
                </div>
                <div className="local-note">
                  <ShieldCheck size={17} />
                  <p>
                    No accounts. No database.
                    <br />
                    <span>Your projects stay in this browser.</span>
                  </p>
                </div>
              </aside>
              <section className="canvas-panel" aria-label="Page workspace">
                <div className="canvas-toolbar">
                  <div className="project-name">
                    <span className="file-icon">
                      <FileCode2 size={15} />
                    </span>
                    <label className="sr-only" htmlFor="project-name">
                      Project name
                    </label>
                    <input
                      id="project-name"
                      value={project.name}
                      maxLength={80}
                      onChange={(e) =>
                        updateProject({
                          ...project,
                          name: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                    />
                    <span className="local-badge">LOCAL</span>
                  </div>
                  <div className="canvas-actions">
                    <button
                      className="icon-button"
                      title="Undo saved change"
                      aria-label="Undo saved change"
                      disabled={project.cursor < 0}
                      onClick={() => moveHistory(-1)}
                    >
                      <Undo2 size={16} />
                    </button>
                    <button
                      className="icon-button"
                      title="Redo saved change"
                      aria-label="Redo saved change"
                      disabled={project.cursor >= project.versions.length - 1}
                      onClick={() => moveHistory(1)}
                    >
                      <Redo2 size={16} />
                    </button>
                    <span className="toolbar-separator" />
                    <button
                      className="icon-button"
                      title="Edit page source"
                      aria-label="Edit page source"
                      onClick={() => openImport(true)}
                    >
                      <Code2 size={16} />
                    </button>
                    <button
                      className={`icon-button ${inspector ? "on" : ""}`}
                      title="Toggle inspector"
                      aria-label="Toggle inspector"
                      aria-pressed={inspector}
                      onClick={() => setInspector(!inspector)}
                    >
                      <PanelRightClose size={16} />
                    </button>
                  </div>
                </div>
                <div className="viewport-toolbar">
                  <div className="device-tabs" aria-label="Preview size">
                    {(
                      [
                        [1040, Monitor, "Desktop"],
                        [768, Tablet, "Tablet"],
                        [390, Smartphone, "Mobile"],
                      ] as const
                    ).map(([value, Icon, label]) => (
                      <button
                        key={value}
                        className={device === value ? "selected" : ""}
                        aria-label={label}
                        aria-pressed={device === value}
                        onClick={() => setDevice(value)}
                      >
                        <Icon size={15} />
                      </button>
                    ))}
                  </div>
                  <span className="viewport-size">
                    {device} PX <span>·</span>{" "}
                    {device === 1040
                      ? "DESKTOP"
                      : device === 768
                        ? "TABLET"
                        : "MOBILE"}
                  </span>
                  <button
                    className={`compare-button ${compare ? "selected" : ""}`}
                    aria-pressed={compare}
                    onClick={() => setCompare(!compare)}
                  >
                    <SplitSquareHorizontal size={15} /> Compare
                  </button>
                </div>
                <div
                  className={`preview-surface ${compare ? "comparing" : ""}`}
                >
                  {compare && (
                    <div className="preview-column">
                      <span className="canvas-caption">ORIGINAL</span>
                      <Preview
                        html={project.html}
                        css={project.baseCss}
                        width={device}
                        label="Original page"
                      />
                    </div>
                  )}
                  <div className="preview-column">
                    <div className="canvas-caption">
                      <span>{compare ? "YOUR VERSION" : "LIVE CANVAS"}</span>
                      <span>
                        {proposal
                          ? "UNSAVED PREVIEW"
                          : "CLICK TO SELECT AN ELEMENT"}
                      </span>
                    </div>
                    <Preview
                      html={project.html}
                      css={afterCss}
                      width={device}
                      label="Working preview"
                      onSelect={selectElement}
                    />
                  </div>
                </div>
                <div className="canvas-footer">
                  <span>
                    <span
                      className={`save-indicator ${proposal ? "pending" : ""}`}
                    />
                    {proposal
                      ? "Previewing · keep it when it feels right"
                      : storageError
                        ? "In memory · export a backup"
                        : "All changes saved on this device"}
                  </span>
                  <button
                    className="text-button"
                    onClick={() => {
                      setError("");
                      setModal("export");
                    }}
                  >
                    <Download size={14} /> Export project
                  </button>
                </div>
              </section>
              {inspector && (
                <aside className="inspector" aria-label="Change inspector">
                  <div
                    className="inspector-tabs"
                    role="tablist"
                    aria-label="Inspector"
                  >
                    {(["changes", "css", "history"] as const).map((tab, i) => {
                      const Icon = [Sparkles, Braces, History][i];
                      return (
                        <button
                          key={tab}
                          role="tab"
                          aria-selected={inspectorTab === tab}
                          className={inspectorTab === tab ? "selected" : ""}
                          onClick={() => setInspectorTab(tab)}
                        >
                          <Icon size={14} />
                          {tab === "css"
                            ? "CSS"
                            : tab[0].toUpperCase() + tab.slice(1)}
                        </button>
                      );
                    })}
                  </div>
                  {inspectorTab === "changes" ? (
                    <div className="inspector-content">
                      <div className="panel-label">THE LITTLE DETAILS</div>
                      <h3>
                        {proposal
                          ? "A new possibility."
                          : activeVersion
                            ? "Your latest layer."
                            : "Good things start small."}
                      </h3>
                      {proposal || activeVersion ? (
                        <>
                          <span className="source-label">
                            {(proposal || activeVersion)!.source === "demo"
                              ? "BUILT-IN DEMO RECIPE"
                              : (proposal || activeVersion)!.source === "ai"
                                ? "AI-GENERATED CSS"
                                : "YOUR CUSTOM CSS"}
                          </span>
                          <h4>{(proposal || activeVersion)!.label}</h4>
                          <p>{(proposal || activeVersion)!.explanation}</p>
                        </>
                      ) : (
                        <>
                          <div className="empty-illustration">
                            <Layers size={34} />
                            <span>+</span>
                          </div>
                          <p>
                            Try a recipe or describe a change. You’ll see what
                            changed, why it works, and the CSS that made it
                            happen.
                          </p>
                          <div className="mini-steps">
                            <span>
                              <Check size={13} /> Preview before you commit
                            </span>
                            <span>
                              <Check size={13} /> Undo any saved change
                            </span>
                            <span>
                              <Check size={13} /> Export real HTML & CSS
                            </span>
                          </div>
                        </>
                      )}
                      {proposal && (
                        <div className="proposal-actions">
                          <button
                            className="button primary"
                            onClick={keepChange}
                          >
                            <Check size={16} /> Keep change
                          </button>
                          <button
                            className="button secondary"
                            onClick={() => {
                              setProposal(null);
                              setNotice("Preview discarded.");
                            }}
                          >
                            Discard preview
                          </button>
                        </div>
                      )}
                      <div className="inspector-tip">
                        <BookOpen size={17} />
                        <div>
                          <strong>Every change is a chance to learn.</strong>
                          <p>
                            Open the CSS tab to see the rules behind the result.
                          </p>
                          <button
                            className="text-button"
                            onClick={() => setInspectorTab("css")}
                          >
                            Explore the CSS <Code2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : inspectorTab === "css" ? (
                    <div className="inspector-content">
                      <div className="panel-label">UNDER THE SURFACE</div>
                      <h3>Small rules. Real changes.</h3>
                      <p>
                        {proposal
                          ? proposal.explanation
                          : "Write a CSS rule below, or try a recipe to inspect its properties. Everything runs inside the isolated canvas."}
                      </p>
                      {proposal && (
                        <pre
                          className="code-readout"
                          data-testid="proposal-css"
                        >
                          {prettyCss(proposal.css)}
                        </pre>
                      )}
                      <details className="full-css">
                        <summary>View current stylesheet</summary>
                        <pre className="code-readout">{prettyCss(css)}</pre>
                      </details>
                      <label className="field-label" htmlFor="custom-css">
                        YOUR CSS LAYER
                      </label>
                      <textarea
                        id="custom-css"
                        className="code-input"
                        value={draftCss}
                        onChange={(e) => setDraftCss(e.target.value)}
                        spellCheck={false}
                        placeholder={`${selection?.selector || "h1"} {\n  color: #315c3a;\n  line-height: 1.2;\n}`}
                      />
                      <button
                        className="button secondary full-width"
                        onClick={previewManual}
                      >
                        <Code2 size={15} /> Preview CSS
                      </button>
                      {proposal && (
                        <div className="proposal-actions">
                          <button
                            className="button primary"
                            onClick={keepChange}
                          >
                            <Check size={15} /> Keep change
                          </button>
                          <button
                            className="text-button"
                            onClick={() => setProposal(null)}
                          >
                            Discard preview
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="inspector-content">
                      <div className="panel-label">YOUR EXPLORATION, SAVED</div>
                      <h3>A little history.</h3>
                      <p>
                        Restore a saved moment. Starting a new layer from an
                        older version replaces its later branch.
                      </p>
                      <button
                        className={`version-item ${project.cursor === -1 ? "current" : ""}`}
                        onClick={() => {
                          resetTransient();
                          updateProject({ ...project, cursor: -1 });
                        }}
                      >
                        <span className="version-symbol">
                          <FileCode2 size={15} />
                        </span>
                        <span>
                          <strong>Original page</strong>
                          <small>Your starting point</small>
                        </span>
                        {project.cursor === -1 && <Check size={14} />}
                      </button>
                      {project.versions.map((v, i) => (
                        <button
                          className={`version-item ${project.cursor === i ? "current" : ""}`}
                          key={v.id}
                          onClick={() => {
                            resetTransient();
                            updateProject({ ...project, cursor: i });
                          }}
                        >
                          <span className="version-symbol">{i + 1}</span>
                          <span>
                            <strong>{v.label}</strong>
                            <small>
                              {v.source} ·{" "}
                              {new Date(v.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </small>
                          </span>
                          {project.cursor === i && <Check size={14} />}
                        </button>
                      ))}
                      <div className="history-note">
                        Up to 30 snapshots per project. Export a project backup
                        to carry them to another browser.
                      </div>
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>
          <div className="studio-bottom">
            <span>
              <ShieldCheck size={14} /> A safe space to experiment. Your
              original is one undo away.
            </span>
            <a href="#guide">
              <HelpCircle size={14} /> A quick guide
            </a>
          </div>
        </main>
      )}
      <footer className="app-footer">
        <a className="footer-brand" href="#home">
          <Layers size={17} /> LayerMint <span>— made for the curious.</span>
        </a>
        <div>
          <span>Local first. Open by nature.</span>
          <a href={`${github}/blob/main/LICENSE`}>MIT License</a>
          <a href={github}>
            <Github size={14} /> Source code
          </a>
        </div>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <CheckCheck size={17} />
          {notice}
        </div>
      )}
      {error && !modal && (
        <div className="error-toast" role="alert">
          <span>{error}</span>
          <button
            className="icon-button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <input
        ref={fileRef}
        className="sr-only"
        tabIndex={-1}
        type="file"
        accept=".html,.htm,.json,.layermint"
        onChange={readFile}
      />
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div
            ref={modalRef}
            className={`modal ${modal === "import" ? "modal-wide" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            tabIndex={-1}
          >
            <button
              className="modal-close icon-button"
              aria-label="Close dialog"
              onClick={() => setModal(null)}
            >
              <X size={20} />
            </button>
            <div className="eyebrow">
              <span className="tiny-mark">✳</span> MAKE YOURSELF AT HOME
            </div>
            <h2 id="modal-title">
              {modal === "import"
                ? replaceSource
                  ? "A new starting point."
                  : "Bring your own page."
                : modal === "library"
                  ? "Your little collection."
                  : modal === "settings"
                    ? "Choose your creative engine."
                    : "Take your work with you."}
            </h2>
            {modal === "import" ? (
              <>
                <p>
                  Paste HTML and CSS, or open an HTML file or LayerMint project
                  backup. Scripts, forms, and external assets are removed. This
                  is a static page workbench.
                </p>
                {replaceSource && (
                  <div className="inline-warning">
                    Updating the source replaces this project’s version history.
                    Export a backup first if you need those snapshots.
                  </div>
                )}
                <label className="field-label" htmlFor="import-name">
                  PROJECT NAME
                </label>
                <input
                  className="field"
                  id="import-name"
                  value={importName}
                  maxLength={80}
                  onChange={(e) => setImportName(e.target.value)}
                />
                <div className="import-grid">
                  <div>
                    <label className="field-label" htmlFor="import-html">
                      HTML
                    </label>
                    <textarea
                      className="code-input"
                      id="import-html"
                      spellCheck={false}
                      value={importHtml}
                      onChange={(e) => setImportHtml(e.target.value)}
                      placeholder={
                        "<main>\n  <h1>Your next idea</h1>\n  <p>Start with something small.</p>\n</main>"
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="import-css">
                      CSS · OPTIONAL
                    </label>
                    <textarea
                      className="code-input"
                      id="import-css"
                      spellCheck={false}
                      value={importCss}
                      onChange={(e) => setImportCss(e.target.value)}
                      placeholder={
                        "body {\n  font-family: system-ui;\n  padding: 32px;\n}"
                      }
                    />
                  </div>
                </div>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => fileRef.current?.click()}
                  >
                    <FolderOpen size={16} /> Open a file
                  </button>
                  <button
                    className="button primary"
                    disabled={!importHtml.trim()}
                    onClick={importSource}
                  >
                    <Import size={16} />
                    {replaceSource ? "Update source" : "Import page"}
                  </button>
                </div>
              </>
            ) : modal === "library" ? (
              <>
                <p>
                  Saved only in this browser. Export backups before clearing
                  browser data or moving to another device.
                </p>
                <div className="library-list">
                  {projects.map((p) => (
                    <div className="library-row" key={p.id}>
                      <button
                        onClick={() => {
                          resetTransient();
                          setActiveId(p.id);
                          setModal(null);
                        }}
                      >
                        <FileCode2 size={19} />
                        <span>
                          <strong>{p.name || "Untitled exploration"}</strong>
                          <small>
                            {p.versions.length} saved layers ·{" "}
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </small>
                        </span>
                        {p.id === project.id && <Check size={16} />}
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Delete ${p.name}`}
                        disabled={projects.length === 1}
                        onClick={() => {
                          if (
                            confirm(
                              `Delete “${p.name}” from this browser? Export it first if you need a backup.`,
                            )
                          ) {
                            const next = projects.filter(
                              (item) => item.id !== p.id,
                            );
                            setProjects(next);
                            if (p.id === project.id) {
                              resetTransient();
                              setActiveId(next[0].id);
                            }
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload size={16} /> Restore backup
                  </button>
                  <button
                    className="button primary"
                    disabled={projects.length >= MAX_PROJECTS}
                    onClick={createDemo}
                  >
                    <Plus size={16} /> New demo project
                  </button>
                </div>
              </>
            ) : modal === "settings" ? (
              <>
                <p>
                  The built-in demo works immediately. Connect your own local AI
                  server for open-ended instructions. API keys stay on your
                  computer, outside the website.
                </p>
                <div className="engine-card">
                  <span className="engine-icon">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <strong>Built-in demo</strong>
                    <p>
                      Curated, deterministic CSS recipes. No AI calls or keys.
                    </p>
                  </div>
                  <button
                    className="button secondary"
                    onClick={() => {
                      setAi(false);
                      setConsent(false);
                      cancelRequest();
                      setModal(null);
                      setNotice("Built-in demo selected.");
                    }}
                  >
                    {ai ? "Use demo" : "Active"}
                  </button>
                </div>
                <div className="engine-setup">
                  <h3>Bring your own AI</h3>
                  <ol>
                    <li>
                      Install LayerMint locally and copy{" "}
                      <code>.env.example</code> to <code>.env</code>.
                    </li>
                    <li>
                      Add your Anthropic API key to <code>.env</code>.
                    </li>
                    <li>
                      Run <code>npm run dev:ai</code> in another terminal.
                    </li>
                  </ol>
                  <label htmlFor="endpoint" className="field-label">
                    LOCAL GENERATOR URL
                  </label>
                  <input
                    id="endpoint"
                    className="field"
                    value={endpoint}
                    onChange={(e) => {
                      setEndpoint(e.target.value);
                      setAi(false);
                      setConsent(false);
                    }}
                  />
                  <p className="small-copy">
                    AI calls use your provider account and may incur charges.
                    GitHub Pages hosts the demo only; it does not run the
                    generator. For the simplest AI setup, use the app locally
                    too.
                  </p>
                  <button
                    className="button primary"
                    onClick={() => void connectAi()}
                    disabled={busy}
                  >
                    {busy ? (
                      <Loader2 size={16} className="spin" />
                    ) : (
                      <Settings2 size={16} />
                    )}{" "}
                    Connect local server
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  Export the current saved version. Your code has no LayerMint
                  runtime dependency.
                </p>
                {proposal && (
                  <div className="inline-warning">
                    Keep or discard the active preview before exporting.
                  </div>
                )}
                <div className="export-options">
                  <button
                    disabled={Boolean(proposal)}
                    onClick={() => exportProject("zip")}
                  >
                    <FolderOpen size={23} />
                    <span>
                      <strong>HTML + CSS bundle</strong>
                      <small>
                        A ZIP with index.html, styles.css, and an editable
                        project backup.
                      </small>
                    </span>
                    <Download size={17} />
                  </button>
                  <button
                    disabled={Boolean(proposal)}
                    onClick={() => exportProject("html")}
                  >
                    <FileCode2 size={23} />
                    <span>
                      <strong>Single HTML file</strong>
                      <small>
                        Your static page with the stylesheet embedded. Open it
                        directly.
                      </small>
                    </span>
                    <Download size={17} />
                  </button>
                  <button
                    disabled={Boolean(proposal)}
                    onClick={() => exportProject("json")}
                  >
                    <History size={23} />
                    <span>
                      <strong>LayerMint project backup</strong>
                      <small>
                        Keep the source and every saved layer. Reimport to keep
                        editing.
                      </small>
                    </span>
                    <Download size={17} />
                  </button>
                </div>
              </>
            )}
            {error && (
              <div className="inline-error" role="alert">
                {error}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Try again.";
}
function prettyCss(css: string) {
  return css
    .replace(/\{/g, " {\n  ")
    .replace(/;/g, ";\n  ")
    .replace(/\}/g, "\n}\n\n");
}

function Home({ onMode }: { onMode: (mode: Mode) => void }) {
  return (
    <main id="main-content" className="home-page">
      <section className="home-hero">
        <div className="hero-kicker">
          <span>✳</span> A FRESH LAYER OF POSSIBILITY
        </div>
        <h1>
          Make a page
          <br />
          feel more <em>you.</em>
          <span className="hero-period">✳</span>
        </h1>
        <p>
          A place to redesign, find a little clarity, and learn the CSS along
          the way. Bring a page. Follow an idea. See what grows.
        </p>
        <div className="hero-buttons">
          <a className="button primary large" href="#studio">
            <WandSparkles size={19} /> Open the workbench
          </a>
          <a className="button secondary large" href="#guide">
            <BookOpen size={18} /> Take a quick tour
          </a>
        </div>
        <div className="hero-assurances">
          <span>
            <Check size={14} /> No sign-up
          </span>
          <span>
            <Check size={14} /> No database
          </span>
          <span>
            <Check size={14} /> No API key for the demo
          </span>
        </div>
        <div className="hero-visual">
          <div className="visual-top">
            <span>
              <i />
              <i />
              <i />
            </span>
            <span>YOUR NEXT EXPLORATION</span>
            <span>
              <Layers size={14} /> layermint
            </span>
          </div>
          <div className="visual-content">
            <div className="visual-controls">
              <span className="eyebrow">A LITTLE INSPIRATION</span>
              <div className="floating-prompt">
                <Sparkles size={18} />
                <span>Make room for a fresh perspective.</span>
              </div>
              <span className="visual-code">
                h1 {"{"}
                <br />
                &nbsp; font-size: clamp(36px, 5vw, 64px);
                <br />
                &nbsp; letter-spacing: -.04em;
                <br />
                {"}"}
              </span>
              <div className="visual-success">
                <Check size={15} /> A small change. A whole new feeling.
              </div>
            </div>
            <div className="visual-page">
              <span>fieldnotes®</span>
              <div className="visual-page-grid">
                <div>
                  <small>A SMALL JOURNAL FOR CURIOUS PEOPLE</small>
                  <h2>
                    A little less noise.
                    <br />A little more <em>noticing.</em>
                  </h2>
                  <p>Good ideas grow in the quiet moments.</p>
                  <span className="visual-cta">Explore the journal</span>
                </div>
                <div className="visual-art">
                  <span>✳</span>
                </div>
              </div>
              <div className="visual-lines">
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <span className="visual-sticker">
            <Leaf size={17} /> LOCAL FIRST. ALWAYS YOURS.
          </span>
        </div>
      </section>
      <section className="home-modes">
        <div className="section-title">
          <div>
            <div className="eyebrow">ONE WORKBENCH. THREE WAYS IN.</div>
            <h2>Follow your curiosity.</h2>
          </div>
          <p>
            You don’t have to be a designer.
            <br />
            You just need a “what if”.
          </p>
        </div>
        <div className="mode-cards">
          {(
            [
              {
                mode: "redesign",
                icon: WandSparkles,
                name: "Redesign",
                tag: "THE MAIN EVENT",
                detail: "Try a new direction.",
                text: "Explore typography, colours, spacing, and layout. Preview a new look without losing your starting point.",
              },
              {
                mode: "readability",
                icon: Leaf,
                name: "Readability",
                tag: "A CALMER KIND OF WEB",
                detail: "Make the words matter.",
                text: "Give text room to breathe, quiet the decorative noise, and find a more comfortable reading rhythm.",
              },
              {
                mode: "learn",
                icon: Braces,
                name: "Learn CSS",
                tag: "LOOK UNDER THE SURFACE",
                detail: "See what makes it work.",
                text: "Connect each visual change to real CSS. Explore small lessons, edit a rule, and watch the canvas respond.",
              },
            ] as const
          ).map((item) => (
            <button
              className={`mode-card ${item.mode}`}
              key={item.mode}
              onClick={() => onMode(item.mode)}
            >
              <div>
                <item.icon size={25} />
                <span>{item.tag}</span>
              </div>
              <h3>
                {item.name}
                <span>↗</span>
              </h3>
              <strong>{item.detail}</strong>
              <p>{item.text}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="home-how">
        <div className="eyebrow">FROM “WHAT IF” TO “THAT’S IT”.</div>
        <h2>A small, satisfying loop.</h2>
        <div className="how-steps">
          <div>
            <Import size={24} />
            <h3>Bring a page</h3>
            <p>Start with the sample or import your own HTML and CSS.</p>
          </div>
          <div>
            <MousePointer2 size={24} />
            <h3>Follow an idea</h3>
            <p>
              Select an element, try a demo recipe, or connect your local AI.
            </p>
          </div>
          <div>
            <SplitSquareHorizontal size={24} />
            <h3>Find your version</h3>
            <p>Compare, resize, inspect the CSS, and undo freely.</p>
          </div>
          <div>
            <Download size={24} />
            <h3>Make it yours</h3>
            <p>Save locally. Export your code. Keep creating anywhere.</p>
          </div>
        </div>
      </section>
      <section className="home-open">
        <div>
          <Github size={35} />
          <h2>
            Open by nature.
            <br />
            Better together.
          </h2>
          <p>
            LayerMint is an MIT-licensed project. Run it locally, explore the
            source, and help shape what comes next.
          </p>
        </div>
        <a
          className="button light large"
          href={github}
          target="_blank"
          rel="noreferrer"
        >
          <Github size={19} /> Explore on GitHub
        </a>
      </section>
    </main>
  );
}

function Guide() {
  return (
    <main id="main-content" className="guide-page">
      <div className="eyebrow">
        <BookOpen size={16} /> A QUICK FIELD GUIDE
      </div>
      <h1>
        A little guidance.
        <br />A lot of possibility.
      </h1>
      <p className="guide-intro">
        Start with the demo. Bring your own page when you’re ready. Everything
        you need to know is right here.
      </p>
      <div className="guide-layout">
        <aside>
          <a href="#studio" className="button primary">
            <WandSparkles size={16} /> Try it now
          </a>
          <a href={`${github}#installation`}>
            Installation on GitHub <ExternalLink size={14} />
          </a>
          <a href={`${github}/blob/main/docs/ARCHITECTURE.md`}>
            How it is built <ExternalLink size={14} />
          </a>
        </aside>
        <div className="guide-sections">
          <section>
            <span className="eyebrow">START HERE</span>
            <h2>Your first five minutes</h2>
            <ol>
              <li>
                Open the workbench. The Fieldnotes example is ready to edit.
              </li>
              <li>
                Choose <strong>Redesign</strong>, <strong>Readability</strong>,
                or <strong>Learn CSS</strong>.
              </li>
              <li>
                Try a built-in recipe. The canvas changes, but nothing is
                committed yet.
              </li>
              <li>
                Use <strong>Compare</strong> and the device controls. Open the
                CSS tab to inspect the rules.
              </li>
              <li>
                Choose <strong>Keep change</strong>. Undo and redo navigate your
                saved layers.
              </li>
              <li>
                Export HTML/CSS or a project backup. Your work stays yours.
              </li>
            </ol>
          </section>
          <section>
            <span className="eyebrow">BRING YOUR OWN</span>
            <h2>A page, not an entire application</h2>
            <p>
              Import an HTML file or paste markup and CSS. Inline styles are
              extracted into validated CSS. Active content, forms, event
              handlers, remote images, and external stylesheets are removed. You
              can edit the sanitized source from the code button above the
              canvas.
            </p>
            <p>
              LayerMint works with static HTML/CSS. It does not import React
              applications, sign into websites, or modify a live page on another
              domain. URL importing is intentionally outside this release.
            </p>
          </section>
          <section>
            <span className="eyebrow">THE DEMO & THE AI</span>
            <h2>Two engines. One workbench.</h2>
            <p>
              <strong>Demo mode</strong> uses curated CSS recipes. Common
              requests about text size, spacing, dark palettes, and responsive
              grids map to those recipes. It is deterministic and does not
              pretend to be an AI model.
            </p>
            <p>
              <strong>Local AI mode</strong> sends your instruction, bounded
              CSS, and sanitized page or selected-element context through a
              server on your own computer to Anthropic. You review and allow the
              context first. API calls may incur provider charges.
            </p>
            <pre>
              <code>
                {
                  "git clone https://github.com/TIG3R187/layermint.git\ncd layermint\nnpm ci\nnpm run dev\n\n# Optional: copy .env.example to .env, add your key\n# Then, in a second terminal:\nnpm run dev:ai"
                }
              </code>
            </pre>
            <p>
              Requires Node.js 24 or newer and npm. The demo website is static
              and contains no API keys. For AI, run the website locally as well
              to avoid browser restrictions on public sites connecting to local
              services.
            </p>
          </section>
          <section>
            <span className="eyebrow">SAVED ON YOUR SIDE</span>
            <h2>Local means local.</h2>
            <p>
              Up to eight projects and thirty snapshots per project are stored
              in this browser’s local storage. There is no cloud account or
              cross-device sync. Private browsing, storage limits, and clearing
              browser data can remove projects.
            </p>
            <p>
              Export a <strong>LayerMint project backup</strong> to move your
              work, or a ZIP containing clean HTML, CSS, and the editable
              project. Creating a new layer from an older snapshot replaces the
              later branch.
            </p>
          </section>
          <section>
            <span className="eyebrow">A SAFE SPACE TO EXPLORE</span>
            <h2>Boundaries that keep the focus clear.</h2>
            <p>
              Imported markup is sanitized. CSS is parsed before use; network
              resources and executable constructs are blocked. The canvas runs
              in a sandbox with no same-origin access. Generated JavaScript is
              never accepted.
            </p>
            <p>
              These controls reduce risk; they are not a substitute for
              reviewing sensitive imported content. Readability presets are
              design aids, not a certified accessibility audit. Only share
              content you intend to send to your chosen AI provider.
            </p>
          </section>
          <section>
            <span className="eyebrow">MAKE IT YOUR OWN</span>
            <h2>Contribute a little layer.</h2>
            <p>
              Add a demo recipe, improve a lesson, report a bug, or help make
              the workbench more accessible. The repository includes
              architecture notes, contribution instructions, tests, and a
              roadmap.
            </p>
            <a
              className="button secondary"
              href={`${github}/blob/main/CONTRIBUTING.md`}
            >
              <Github size={16} /> Contribution guide
            </a>
          </section>
        </div>
      </div>
    </main>
  );
}
