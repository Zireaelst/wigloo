"use client";
import { t } from "@/lib/dil";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FxEvent, View } from "./types";

export async function api<T = any>(path: string, token: string | null, body?: unknown, jwt?: string | null): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api/rooms" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", ...(token ? { "x-token": token } : {}), ...(jwt ? { Authorization: "Bearer " + jwt } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch { throw new Error(t("Bağlantı koptu. İnternetini kontrol et.")); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(t(d.error || "Bir şeyler ters gitti.", ...(d.vars || []))), { status: r.status });
  return d;
}

export const keep = {
  get: (k: string) => { try { return localStorage.getItem("k26:" + k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem("k26:" + k, v); } catch {} },
  del: (k: string) => { try { localStorage.removeItem("k26:" + k); } catch {} },
};

/** Odayı canlı tutar: bildirim gelince tazeler, bildirim kaçarsa da birkaç saniyede bir yoklar. */
export function useRoom(code: string, token: string | null, onFx?: (e: FxEvent) => void) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const offset = useRef(0);
  const busy = useRef(false);
  const again = useRef(false);
  const fx = useRef(onFx);
  fx.current = onFx;
  const wantsFx = Boolean(onFx);

  const refresh = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    try {
      do {
        again.current = false;
        const t0 = Date.now();
        const v = await api<View>("/" + code, token);
        offset.current = v.now - (t0 + Date.now()) / 2;
        setView((old) => (old && old.room.rev > v.room.rev && old.room.createdAt === v.room.createdAt ? old : v));
        setError(null);
      } while (again.current);
    } catch (e: any) { setError({ message: e.message, status: e.status }); }
    finally { busy.current = false; }
  }, [code, token]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    const wake = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", wake); };
  }, [refresh]);

  const ready = Boolean(view);
  const rtUrl = view?.rt?.url, rtKey = view?.rt?.key;
  useEffect(() => {
    if (!ready) return;
    if (!rtUrl || !rtKey) {
      const a = new EventSource(`/api/rooms/${code}/stream`);
      a.onmessage = refresh;
      const b = wantsFx ? new EventSource(`/api/rooms/${code}/stream?fx=1`) : null;
      if (b) b.onmessage = (m) => fx.current?.(JSON.parse(m.data));
      return () => { a.close(); b?.close(); };
    }
    let off = () => {};
    let dead = false;
    import("@supabase/supabase-js").then(({ createClient }) => {
      if (dead) return;
      const sb = createClient(rtUrl, rtKey, { auth: { persistSession: false } });
      sb.channel("room:" + code).on("broadcast", { event: "m" }, () => refresh()).subscribe((s) => s === "SUBSCRIBED" && refresh());
      if (wantsFx) sb.channel("fx:" + code).on("broadcast", { event: "m" }, (m) => fx.current?.(m.payload as FxEvent)).subscribe();
      off = () => { sb.removeAllChannels(); };
    });
    return () => { dead = true; off(); };
  }, [ready, rtUrl, rtKey, code, refresh, wantsFx]);

  const act = useCallback(async (op: string, data: object = {}) => {
    const r = await api("/" + code, token, { op, ...data });
    refresh();
    return r;
  }, [code, token, refresh]);

  const serverNow = useCallback(() => Date.now() + offset.current, []);
  return useMemo(() => ({ view, error, refresh, act, serverNow }), [view, error, refresh, act, serverNow]);
}

/** Zamana bağlı ekranlar için: her `ms` milisaniyede yeniden çizer */
export function useTick(ms: number, on = true) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms, on]);
}

/* ---------- Fotoğraf ve PDF ---------- */
const toBlob = (c: HTMLCanvasElement, q = 0.85) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error(t("Fotoğraf işlenemedi.")))), "image/jpeg", q));

async function loadImage(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch { throw new Error(t("Bu dosya açılamadı. JPG veya PNG dene.")); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}

export async function shrink(file: Blob, max = 1600, square = false) {
  const img = await loadImage(file);
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement("canvas");
  const x = c.getContext("2d")!;
  if (square) {
    const m = Math.min(w, h);
    c.width = c.height = Math.min(max, m);
    x.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, c.width, c.height);
  } else {
    const k = Math.min(1, max / Math.max(w, h));
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
  }
  return toBlob(c);
}

export async function uploadImage(code: string, token: string, blob: Blob, owner?: string): Promise<string> {
  const send = () => fetch(`/api/rooms/${code}/upload${owner ? "?for=" + owner : ""}`, { method: "POST", headers: { "x-token": token, "Content-Type": "image/jpeg" }, body: blob, signal: AbortSignal.timeout(30000) });
  // Bağlantı bir an kopunca kırk sayfalık yükleme baştan başlamasın
  let r: Response | undefined;
  for (let i = 0; !r; i++) {
    try { r = await send(); if (r.status >= 500 && i < 3) r = undefined; } catch { if (i >= 3) throw new Error(t("Bağlantı koptu. İnternetini kontrol edip yeniden dene.")); }
    if (!r) await new Promise((ok) => setTimeout(ok, 1000 * 2 ** i));
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(t(d.error || "Yükleme başarısız oldu.", ...(d.vars || [])));
  return d.url;
}

export const MAX_PAGES = 60;

/** PDF'i telefonda sayfa sayfa resme çevirir; TV'de font ya da yükleme derdi kalmaz. */
export async function pdfToImages(file: File, onPage: (blob: Blob, i: number, total: number) => Promise<void>) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: "/pdfjs/cmaps/", cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/", iccUrl: "/pdfjs/iccs/",
  });
  let doc;
  try { doc = await task.promise; }
  catch (e: any) {
    throw new Error(e?.name === "PasswordException" ? t("Bu PDF şifreli. Şifresiz halini yükle.") : t("PDF açılamadı. Dosyayı yeniden dışa aktarıp dene."));
  }
  const total = Math.min(doc.numPages, MAX_PAGES);
  try {
    for (let i = 1; i <= total; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(1600 / base.width, 1200 / base.height) });
      const c = document.createElement("canvas");
      c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
      // "print": sekme arka plana alınsa da çevirme durmaz
      await page.render({ canvas: c, viewport, background: "#fff", intent: "print" }).promise;
      const blob = await toBlob(c, 0.86);
      page.cleanup();
      c.width = c.height = 0;
      await onPage(blob, i, total);
    }
  } finally { await task.destroy(); }
  return { total, skipped: doc.numPages - total };
}
