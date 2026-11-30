import { useEffect, useMemo, useRef, useState } from "react";
import { frameDocument, type Selection } from "@layermint/core";

export default function Preview({
  html,
  css,
  width,
  label,
  onSelect,
}: {
  html: string;
  css: string;
  width: number;
  label: string;
  onSelect?: (selection: Selection) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(800);
  const token = useMemo(() => crypto.randomUUID().replaceAll("-", ""), []);
  const src = useMemo(
    () => frameDocument(html, css, token, Boolean(onSelect)),
    [html, css, token, Boolean(onSelect)],
  );
  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setAvailable(entry.contentRect.width),
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        !onSelect ||
        event.source !== frame.current?.contentWindow ||
        event.data?.type !== "layermint:select" ||
        event.data.token !== token ||
        !/^node-\d{1,5}$/.test(event.data.id || "")
      )
        return;
      const container = document.createElement("div");
      container.innerHTML = html;
      const el = container.querySelector(`[data-lm-id="${event.data.id}"]`);
      if (!el) return;
      onSelect({
        id: event.data.id,
        selector: `[data-lm-id="${event.data.id}"]`,
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || "").trim().slice(0, 90),
        structure: el.outerHTML.slice(0, 1600),
      });
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [html, onSelect, token]);
  const scale = Math.min(1, Math.max(0.1, available / width));
  return (
    <div ref={host} className="frame-host" style={{ height: 980 * scale }}>
      <iframe
        ref={frame}
        title={label}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={src}
        style={{ width, height: 980, transform: `scale(${scale})` }}
      />
    </div>
  );
}
