"use client";
import { t } from "@/lib/dil";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Anim, Deck, Fx, GuessQ, Player, Slide, SlideKind } from "@/lib/types";
import { MAX_PAGES, api, pdfToImages, shrink, uploadImage } from "@/lib/client";
import { STICKERS } from "@/lib/defaults";
import { INTROS, MONTHS, SLIDE_SOUNDS } from "@/lib/sahne";
import { playIntro, playSound, unlock } from "@/lib/sound";
import { ArrowsDownUp, Copy, Play, Plus, Trash } from "@phosphor-icons/react";
import { Emo, Sheet } from "./bits";
import { ANIM_NAMES, FX_ICON, FX_NAMES, KIND_INFO, SlideView, THEMES } from "./SlideView";

const nid = () => Math.random().toString(36).slice(2, 10);
const mk = (kind: SlideKind, o: Partial<Slide> = {}): Slide => ({ id: nid(), kind, theme: "kobalt", anim: "pop", fx: "none", items: [], photos: [], ...o });

const blank = (kind: SlideKind, name: string): Slide => ({
  page: mk("page"),
  cover: mk("cover", { title: t("{0} Wrapped", name), text: t("Bu yıl neler oldu neler"), theme: "domates", fx: "confetti", sticker: "noel-el" }),
  stat: mk("stat", { title: t("Bu yıl tam"), value: "347", text: t("kez “beş dakikaya oradayım” dedim"), theme: "hardal", sticker: "cay-goster" }),
  photo: mk("photo", { title: t("Yılın karesi"), theme: "gece", anim: "slide" }),
  collage: mk("collage", { title: t("Kanıtlar"), theme: "seker", anim: "spin" }),
  list: mk("list", { title: t("Yılın Top 5'i"), items: ["", "", "", "", ""], theme: "nane", anim: "slide", sticker: "🏆" }),
  quote: mk("quote", { text: t("Bir daha asla"), title: t("Ben, her pazartesi"), theme: "krem", anim: "type", sticker: "🤡" }),
  versus: mk("versus", { items: [t("Haftada 3 gün spor"), t("Üyelik kartımı kaybettim")], theme: "kobalt", anim: "slide" }),
  poll: mk("poll", { title: t("Sizce bu yıl kaç kere taşındım?"), items: ["1", "2", "3", t("Hâlâ kolideyim")], answer: 3, theme: "nane" }),
  cloud: mk("cloud", { title: t("{0} deyince aklınıza ne geliyor?", name), theme: "gece" }),
  mystery: mk("mystery", { title: t("Sizce bu ne?"), text: t("Cevabı buraya yaz"), theme: "domates", sound: "gerilim" }),
  chart: mk("chart", { title: t("En çok neye para verdim?"), items: [t("Kahve"), t("Taksi"), t("Yemek siparişi"), t("Kira"), t("Spor salonu")], nums: [412, 288, 530, 610, 12], theme: "seker" }),
  months: mk("months", { title: t("Bu yılki ruh halim"), nums: [6, 5, 4, 7, 8, 9, 10, 8, 5, 3, 1, 6], items: [t("Tatil"), t("Kasım depresyonu")], theme: "kobalt" }),
  card: mk("card", { title: name, text: t("Santrfor, yedek"), items: [t("Uyku"), t("Para yönetimi"), t("Dakiklik"), t("Dedikodu"), t("Mutfak")], nums: [98, 7, 23, 91, 46], theme: "gece" }),
  song: mk("song", { title: t("Şarkının adı"), text: t("Söyleyen"), theme: "seker", anim: "slide" }),
}[kind]);

const starter = (name: string): Slide[] => [
  blank("cover", name),
  blank("stat", name),
  mk("photo", { title: t("Yılın karesi"), text: t("Buraya hikâyesini yaz"), theme: "gece", anim: "slide" }),
  mk("list", { title: t("En çok yaptığım 5 şey"), items: [t("Uyumak"), t("Uyuyamamak"), t("Kahve"), t("Plan iptal etmek"), t("Pişman olmak")], theme: "nane", anim: "slide", sticker: "🏆" }),
  blank("versus", name),
  mk("quote", { text: t("Bir daha asla"), title: t("Ben, her pazartesi"), theme: "krem", anim: "type", sticker: "🤡" }),
  mk("collage", { title: t("Bu yıldan kalanlar"), theme: "seker", anim: "spin", fx: "hearts" }),
  mk("cover", { title: t("Yeni yıl kork benden"), text: t("İzlediğiniz için teşekkürler"), theme: "gece", anim: "zoom", fx: "confetti", sticker: "ayi-kupa" }),
];

const TEMPLATES: { name: string; icon: string; hint: string; make: (n: string) => Slide[] }[] = [
  { name: t("Klasik Wrapped"), icon: "🎬", hint: t("8 slayt, her şeyden biraz"), make: starter },
  { name: t("İstatistik manyağı"), icon: "📊", hint: t("7 slayt: sayılar, grafikler, oyuncu kartı"), make: (n) => [
    blank("cover", n), blank("card", n), blank("stat", n), blank("chart", n), blank("months", n), blank("song", n),
    mk("quote", { text: t("Veriler yalan söylemez, ben söylerim"), title: n, theme: "krem", anim: "type" }) ] },
  { name: t("Seyirciyle inatlaş"), icon: "🗳️", hint: t("6 slayt: anket, bulut, gizli fotoğraf"), make: (n) => [
    blank("cover", n), blank("cloud", n), blank("poll", n), blank("mystery", n),
    mk("poll", { title: t("Yeni yılda hangisini gerçekten yaparım?"), items: [t("Spor"), t("Dil öğrenmek"), t("Erken uyumak"), t("Hiçbiri")], theme: "hardal" }),
    mk("cover", { title: t("Beni tanıdığınız için teşekkürler"), theme: "gece", anim: "zoom", fx: "hearts", sticker: "❤️" }) ] },
  { name: t("Kısa kes"), icon: "⚡", hint: t("4 slayt, iki dakikada biter"), make: (n) => [ blank("cover", n), blank("stat", n), blank("photo", n), blank("quote", n) ] },
];

export function Editor({ code, token, me }: { code: string; token: string; me: Player }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Yeni slayt nereye girsin: null ise sona
  const [spot, setSpot] = useState<number | null>(null);
  const [tpl, setTpl] = useState(false);
  const openAdd = (i: number | null) => { setSpot(i); setAdding(true); };
  // Silinen slayt altı saniye boyunca geri alınabilir
  const [gone, setGone] = useState<{ s: Slide; i: number } | null>(null);
  useEffect(() => { if (!gone) return; const t = setTimeout(() => setGone(null), 6000); return () => clearTimeout(t); }, [gone]);
  const [part, setPart] = useState<Part>("icerik");
  const [sorting, setSorting] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState<"ok" | "wait" | "fail">("ok");
  const latest = useRef<Deck | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(() => {
    setErr("");
    api<Deck>("/" + code, token, { op: "getDeck" }).then((d) => { latest.current = d; setDeck(d); }).catch((e) => setErr(e.message));
  }, [code, token]);
  useEffect(load, [load]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    chain.current = chain.current.then(() => api("/" + code, token, { op: "saveDeck", deck: latest.current }))
      .then(() => { if (!dirty.current) setSaved("ok"); })
      .catch(() => { dirty.current = true; setSaved("fail"); timer.current = setTimeout(flush, 4000); });
  }, [code, token]);

  const change = useCallback((fn: (d: Deck) => Deck) => {
    const d = fn(latest.current || { slides: [] });
    latest.current = d;
    dirty.current = true;
    setDeck(d);
    setSaved("wait");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { flush(); e.preventDefault(); } };
    const hide = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hide); flush(); };
  }, [flush]);

  const patch = (id: string, p: Partial<Slide>) => change((d) => ({ ...d, slides: d.slides.map((s) => (s.id === id ? { ...s, ...p } : s)) }));
  const put = (i: number | null, ...s: Slide[]) => change((d) => { const a = [...d.slides]; a.splice(i ?? a.length, 0, ...s); return { ...d, slides: a }; });
  const push = (...s: Slide[]) => put(null, ...s);
  const move = (from: number, to: number) => change((d) => {
    const s = [...d.slides];
    const [x] = s.splice(from, 1);
    s.splice(to, 0, x);
    return { ...d, slides: s };
  });

  const addPdf = async (f?: File) => {
    if (!f) return;
    let where = spot;
    setErr(""); setAdding(false); setBusy(t("PDF açılıyor…"));
    try {
      const { skipped } = await pdfToImages(f, async (blob, i, total) => {
        setBusy(t("Sayfa {0} / {1} hazırlanıyor…", i, total));
        const url = await uploadImage(code, token, blob);
        put(where, mk("page", { photos: [url], theme: "gece", anim: "slide" }));
        if (where !== null) where++;
      });
      if (skipped) setErr(t("İlk {0} sayfa alındı, {1} sayfa dışarıda kaldı.", MAX_PAGES, skipped));
    } catch (e: any) { setErr(e.message); }
    setBusy("");
  };
  const upload = async (files: FileList | null, use: (urls: string[]) => void) => {
    if (!files?.length) return;
    setErr("");
    const urls: string[] = [];
    try {
      const list = [...files];
      for (const [i, f] of list.entries()) {
        setBusy(t("Fotoğraf {0} / {1} yükleniyor…", i + 1, list.length));
        urls.push(await uploadImage(code, token, await shrink(f)));
      }
    } catch (e: any) { setErr(e.message); }
    if (urls.length) use(urls);
    setBusy("");
  };

  if (!deck) return err ? <div className="card"><p className="err">{err}</p><button className="btn" onClick={load}>{t("Yeniden dene")}</button></div> : <p className="muted pad">{t("Sunumun geliyor…")}</p>;
  const open = deck.slides.find((s) => s.id === openId);
  const status = saved === "ok" ? t("Kaydedildi") : saved === "wait" ? t("Kaydediliyor…") : t("Kaydedilemedi, yeniden deneniyor");
  // Bileşen değil öğe: her çizimde yeniden yaratılırsa dosya penceresi açıkken seçilen PDF kaybolur
  const pdfInput = <input type="file" accept="application/pdf,.pdf" onChange={(e) => { addPdf(e.target.files?.[0]); e.target.value = ""; }} />;

  if (open) return (
    <SlideForm
      key={open.id} s={open} part={part} setPart={setPart} at={deck.slides.indexOf(open)} total={deck.slides.length}
      step={(by) => { setErr(""); setOpenId(deck.slides[deck.slides.indexOf(open) + by].id); window.scrollTo({ top: 0 }); }} status={status} busy={busy} err={err}
      patch={(p) => patch(open.id, p)}
      applyAll={(p) => change((d) => ({ ...d, slides: d.slides.map((s) => ({ ...s, ...p })) }))}
      upload={upload} close={() => { setErr(""); setOpenId(null); }}
    />
  );

  return (
    <div className="editor">
      {busy && <div className="busy" role="status"><i />{busy}</div>}
      {err && <p className="err" role="alert">{err}</p>}

      {!deck.slides.length ? (
        <div className="starts">
          <h2>{t("Sunumunu nasıl hazırlayacaksın?")}</h2>
          <label className="start s1">{pdfInput}<Emo e="📄" /><strong>{t("PDF yükle")}</strong><span>{t("Canva, PowerPoint ya da Keynote'tan PDF olarak indir, buraya bırak. Her sayfa bir slayt olur.")}</span></label>
          <button className="start s2" onClick={() => setTpl(true)}><Emo e="ayi-goster" /><strong>{t("Hazır şablonla başla")}</strong><span>{t("4 şablondan birini seç, yazıları ve fotoğrafları değiştir, bitti.")}</span></button>
          <button className="start s3" onClick={() => openAdd(null)}><Emo e="kedi-goster" /><strong>{t("Sıfırdan yap")}</strong><span>{t("Slaytları tek tek kendin seç.")}</span></button>
        </div>
      ) : (
        <>
          <div className="ed-bar">
            <div><strong>{t("{0} slayt", deck.slides.length)}</strong><small role="status">{status}</small></div>
            {deck.slides.length > 1 && <button className="btn ghost ico" aria-label={t("Slaytları sırala")} onClick={() => setSorting(true)}><ArrowsDownUp weight="bold" size={22} /></button>}
            <button className="btn ghost ico" aria-label={t("Sunumu izle")} onClick={() => setPreview(0)}><Play weight="fill" size={22} /></button>
            <button className="btn" onClick={() => openAdd(null)}>{t("Slayt ekle")}</button>
          </div>
          <ul className="thumbs">
            {deck.slides.map((s, i) => (
              <li key={s.id}>
                <button className="thumb" onClick={() => setOpenId(s.id)} aria-label={t("{0}. slaytı düzenle: {1}", i + 1, KIND_INFO[s.kind].name)}><SlideView slide={s} still /></button>
                <div className="thumb-b">
                  <span>{i + 1}. {KIND_INFO[s.kind].name}{s.sound && <Emo e="🔊" />}{s.note && <Emo e="📝" />}</span>
                  <button aria-label={t("{0}. slaytı çoğalt", i + 1)} onClick={() => put(i + 1, { ...s, id: nid() })}><Copy weight="bold" size={20} /></button>
                  <button aria-label={t("{0}. slaytı sil", i + 1)} onClick={() => { setGone({ s, i }); change((d) => ({ ...d, slides: d.slides.filter((x) => x.id !== s.id) })); }}><Trash weight="bold" size={20} /></button>
                </div>
                {i < deck.slides.length - 1 && <button className="ins" onClick={() => openAdd(i + 1)}><Plus weight="bold" size={16} />{t("Araya ekle")}</button>}
              </li>
            ))}
          </ul>
          <section className="card"><h3>{t("Sahneye çıkış müziğin")}</h3>
            <div className="chips"><button aria-pressed={!deck.intro} onClick={() => change((d) => ({ ...d, intro: undefined }))}>{t("Yalnızca alkış")}</button>{INTROS.map((m) => <button key={m.id} aria-pressed={deck.intro === m.id} onClick={() => { unlock(); playIntro(m.id); change((d) => ({ ...d, intro: m.id })); }}><Emo e={m.emoji} />{m.name}</button>)}</div>
          </section>
          <div id="tahmin"><GuessForm g={deck.guess} set={(g) => change((d) => ({ ...d, guess: g }))} /></div>
        </>
      )}

      {adding && (
        <Sheet title={spot === null ? t("Slayt ekle") : t("{0}. slayttan sonra ekle", spot)} close={() => setAdding(false)}>
            <label className="start s1 slim">{pdfInput}<Emo e="📄" /><strong>{t("PDF yükle")}</strong><span>{spot === null ? t("Sayfalar sona eklenir") : t("Sayfalar buraya girer")}</span></label>
            <label className="start s4 slim"><input type="file" accept="image/*" multiple onChange={(e) => { const at = spot; setAdding(false); upload(e.target.files, (u) => put(at, ...u.map((x) => mk("photo", { photos: [x], theme: "gece", anim: "slide" })))); }} /><Emo e="📸" /><strong>{t("Toplu fotoğraf")}</strong><span>{t("Seçtiğin her fotoğraf bir slayt olur")}</span></label>
            <div className="kinds">
              {(Object.keys(KIND_INFO) as SlideKind[]).filter((k) => k !== "page").map((k) => (
                <button key={k} onClick={() => { const s = blank(k, me.name); put(spot, s); setAdding(false); setOpenId(s.id); }}>
                  <SlideView slide={blank(k, me.name)} still />
                  <strong>{KIND_INFO[k].name}</strong><span>{KIND_INFO[k].hint}</span>
                </button>
              ))}
            </div>
        </Sheet>
      )}
      {tpl && (
        <Sheet title={t("Şablon seç")} close={() => setTpl(false)}>
            {TEMPLATES.map((t, i) => <button key={t.name} className={`start slim s${i + 1}`} onClick={() => { push(...t.make(me.name)); setTpl(false); }}><Emo e={t.icon} /><strong>{t.name}</strong><span>{t.hint}</span></button>)}
        </Sheet>
      )}
      {sorting && <Sorter slides={deck.slides} move={move} close={() => setSorting(false)} />}
      {gone && <div className="undo" role="status"><span>{t("Slayt silindi")}</span><button onClick={() => { put(gone.i, gone.s); setGone(null); }}>{t("Geri al")}</button></div>}
      {preview !== null && <Preview slides={deck.slides} i={preview} set={setPreview} />}
    </div>
  );
}

/** Sıralama: taşınacak slayda dokun, sonra gideceği yere dokun. Uzun PDF'lerde sürüklemekten kolay. */
function Sorter({ slides, move, close }: { slides: Slide[]; move: (from: number, to: number) => void; close: () => void }) {
  const [held, setHeld] = useState<number | null>(null);
  return (
    <Sheet title={t("Slaytları sırala")} close={close}>
      <p role="status">{held === null ? t("Taşıyacağın slayda dokun.") : t("{0}. slayt elinde. Gideceği yere dokun.", held + 1)}</p>
      <div className="sorter">{slides.map((s, i) => (
        <button key={s.id} aria-pressed={held === i} aria-label={t("{0}. slayt: {1}", i + 1, KIND_INFO[s.kind].name)} onClick={() => {
          if (held === null) return setHeld(i);
          if (held !== i) move(held, i);
          setHeld(null);
        }}><SlideView slide={s} still /><b>{i + 1}</b></button>
      ))}</div>
    </Sheet>
  );
}

function Preview({ slides, i, set }: { slides: Slide[]; i: number; set: (i: number | null) => void }) {
  const s = slides[i];
  const go = (n: number) => set(n < 0 ? 0 : n >= slides.length ? null : n);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(null);
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(i + 1); }
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div className="preview" role="dialog" aria-label={t("Sunum önizleme")}>
      <div className="preview-s" onClick={() => go(i + 1)}><SlideView key={s.id} slide={s} /></div>
      <footer>
        <button className="btn ghost" onClick={() => go(i - 1)} disabled={i === 0}>{t("Geri")}</button>
        <span>{i + 1} / {slides.length}</span>
        <button className="btn" onClick={() => go(i + 1)}>{i === slides.length - 1 ? t("Bitir") : t("İleri")}</button>
      </footer>
      <button className="x" aria-label={t("Önizlemeyi kapat")} onClick={() => set(null)}>✕</button>
    </div>
  );
}

type Part = "icerik" | "gorunum" | "sahne";
type FormProps = {
  part: Part; setPart: (p: Part) => void; at: number; total: number; step: (by: number) => void;
  s: Slide; status: string; busy: string; err: string;
  patch: (p: Partial<Slide>) => void; applyAll: (p: Partial<Slide>) => void;
  upload: (f: FileList | null, use: (u: string[]) => void) => void; close: () => void;
};
function SlideForm({ s, part, setPart, at, total, step, status, busy, err, patch, applyAll, upload, close }: FormProps) {
  const [play, setPlay] = useState(0);
  const again = () => { unlock(); playSound(s.sound); setPlay((n) => n + 1); };
  const setNum = (i: number, v: string) => { const n = [...(s.nums || [])]; while (n.length <= i) n.push(0); n[i] = Math.max(0, Number(v.replace(/\D/g, "")) || 0); patch({ nums: n }); };
  const F = (label: string, key: "title" | "text" | "value", max: number, area = false) => (
    <label className="field"><span>{label}</span>
      {area ? <textarea rows={2} maxLength={max} value={s[key] || ""} onChange={(e) => patch({ [key]: e.target.value })} />
        : <input maxLength={max} value={s[key] || ""} onChange={(e) => patch({ [key]: e.target.value })} />}
    </label>
  );
  const setItem = (i: number, v: string) => { const items = [...(s.items || [])]; while (items.length <= i) items.push(""); items[i] = v; patch({ items }); };
  const setPhoto = (i: number, u?: string) => { const ph = [...(s.photos || [])]; if (u) ph[i] = u; else ph.splice(i, 1); patch({ photos: ph.filter(Boolean) }); };
  const slots = { mystery: 1, card: 1, song: 1, cover: 1, photo: 1, collage: 4, versus: 2 }[s.kind as string] || 0;
  const have = s.photos?.length || 0;

  return (
    <div className="sform">
      <div className="sform-top">
        <button className="btn ghost" onClick={close}>{t("‹ Slaytlar")}</button>
        <div className="sform-n"><b>{at + 1} / {total}</b><small role="status">{status}</small></div>
        <button className="btn ghost" onClick={again}><Play weight="fill" size={18} />{t("Oynat")}</button>
      </div>
      <div className="sform-prev"><SlideView key={play + s.anim + s.fx + s.theme} slide={s} still={play === 0} /></div>
      {busy && <div className="busy" role="status"><i />{busy}</div>}
      {err && <p className="err" role="alert">{err}</p>}

      <nav className="tabs">{([["icerik", t("İçerik")], ["gorunum", t("Görünüm")], ["sahne", t("Ses ve not")]] as const).map(([k, t]) => <button key={k} aria-pressed={part === k} onClick={() => setPart(k)}>{t}</button>)}</nav>

      {part === "icerik" && <>
      {s.kind === "page" && <p>{t("Bu sayfa PDF'inden geldi. Çıkartma ve efekt için Görünüm'e, açılış sesi ve kendi notların için Ses ve not'a geç.")}</p>}
      {slots > 0 && <div className="field"><span>{slots > 1 ? t("Fotoğraflar") : t("Fotoğraf")}</span>
        <div className="slots">
          {Array.from({ length: Math.min(slots, have + 1) }, (_, i) => (
            <div key={i} className="slot">
              <label>{s.photos?.[i] ? <img src={s.photos[i]} alt="" /> : <b>+</b>}
                <input type="file" accept="image/*" multiple={slots > 1} onChange={(e) => {
                  const files = e.target.files;
                  upload(files, (u) => {
                    const ph = [...(s.photos || [])];
                    u.forEach((x, k) => { if (i + k < slots) ph[i + k] = x; });
                    patch({ photos: ph.filter(Boolean) });
                  });
                }} />
              </label>
              {s.photos?.[i] && <button aria-label={t("Fotoğrafı kaldır")} onClick={() => setPhoto(i)}>✕</button>}
            </div>
          ))}
        </div>
        {s.kind === "versus" && <small>{t("Birinci fotoğraf “Beklenti”, ikincisi “Gerçek” tarafına gider.")}</small>}
      </div>}

      {s.kind === "cover" && <>{F(t("Başlık"), "title", 90)}{F(t("Alt yazı"), "text", 260, true)}</>}
      {s.kind === "stat" && <>{F(t("Üst yazı"), "title", 90)}{F(t("Sayı"), "value", 14)}{F(t("Alt yazı"), "text", 260, true)}</>}
      {s.kind === "photo" && <>{F(t("Başlık"), "title", 90)}{F(t("Açıklama"), "text", 260, true)}</>}
      {s.kind === "collage" && F(t("Başlık"), "title", 90)}
      {s.kind === "quote" && <>{F(t("Söz"), "text", 260, true)}{F(t("Kim, ne zaman demiş?"), "title", 90)}</>}
      {s.kind === "list" && <>{F(t("Başlık"), "title", 90)}
        <div className="field"><span>{t("Sıralama (beşinciden birinciye açılır)")}</span>
          {[0, 1, 2, 3, 4].map((i) => <input key={i} aria-label={t("{0}. sıra", i + 1)} placeholder={`${i + 1}.`} maxLength={60} value={s.items?.[i] || ""} onChange={(e) => setItem(i, e.target.value)} />)}
        </div></>}
      {s.kind === "poll" && <>{F(t("Soru"), "title", 90)}
        <div className="field"><span>{t("Şıklar")}</span>
          {[0, 1, 2, 3].map((i) => <div key={i} className="opt"><input type="checkbox" checked={s.answer === i} disabled={!s.items?.[i]} aria-label={t("{0}. şık doğru cevap", i + 1)} onChange={(e) => patch({ answer: e.target.checked ? i : undefined })} /><input aria-label={t("{0}. şık", i + 1)} maxLength={60} value={s.items?.[i] || ""} onChange={(e) => setItem(i, e.target.value)} /></div>)}
          <small>{t("Doğru cevabı işaretlersen sen açana kadar gizli kalır, bilenler 50 puan alır. İşaretlemezsen fikir anketi olur.")}</small>
        </div></>}
      {s.kind === "cloud" && <>{F(t("Soru"), "title", 90)}<small>{t("İzleyenler telefondan en fazla üçer kelime yazar. Aynı kelimeler büyür.")}</small></>}
      {s.kind === "mystery" && <>{F(t("Fotoğraf kapalıyken"), "title", 90)}{F(t("Fotoğraf açılınca"), "text", 120)}</>}
      {s.kind === "song" && <>{F(t("Şarkı"), "title", 90)}{F(t("Söyleyen"), "text", 60)}<small>{t("Fotoğraf olarak albüm kapağını ya da ekran görüntüsünü ekleyebilirsin.")}</small></>}
      {(s.kind === "chart" || s.kind === "card") && <>{F(s.kind === "card" ? t("İsim") : t("Başlık"), "title", 90)}{F(s.kind === "card" ? t("Mevki") : t("Alt yazı"), "text", 90)}
        <div className="field"><span>{s.kind === "card" ? t("Özellikler (0-99)") : t("Yarışanlar ve sayıları")}</span>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="pair"><input aria-label={`${i + 1}. ad`} placeholder={`${i + 1}.`} maxLength={s.kind === "card" ? 18 : 40} value={s.items?.[i] || ""} onChange={(e) => setItem(i, e.target.value)} /><input aria-label={t("{0}. sayı", i + 1)} inputMode="numeric" maxLength={s.kind === "card" ? 2 : 7} value={s.nums?.[i] ?? ""} onChange={(e) => setNum(i, e.target.value)} /></div>)}
        </div></>}
      {s.kind === "months" && <>{F(t("Başlık"), "title", 90)}
        <div className="field"><span>{t("Ay ay modun")}</span><div className="mix">{MONTHS.map((m, i) => <label key={m}><b>{m}</b><input type="range" min={0} max={10} value={s.nums?.[i] ?? 5} onChange={(e) => { const n = MONTHS.map((_, k) => s.nums?.[k] ?? 5); n[i] = Number(e.target.value); patch({ nums: n }); }} /></label>)}</div></div>
        <label className="field"><span>{t("Zirvede ne oldu?")}</span><input maxLength={30} value={s.items?.[0] || ""} onChange={(e) => setItem(0, e.target.value)} /></label>
        <label className="field"><span>{t("Dipte ne oldu?")}</span><input maxLength={30} value={s.items?.[1] || ""} onChange={(e) => setItem(1, e.target.value)} /></label></>}
      {s.kind === "versus" && [t("Beklenti"), t("Gerçek")].map((h, i) => (
        <label key={h} className="field"><span>{h}</span><input maxLength={60} value={s.items?.[i] || ""} onChange={(e) => setItem(i, e.target.value)} /></label>
      ))}

      </>}

      {part === "gorunum" && <>
      {s.kind !== "page" && <div className="field"><span>{t("Renk")}</span>
        <div className="swatches">{THEMES.map((t) => <button key={t} className={`sw th-${t}`} aria-label={t} aria-pressed={s.theme === t} onClick={() => patch({ theme: t })}>Aa</button>)}</div>
      </div>}
      <div className="field"><span>{t("Çıkartma")}</span>
        <div className="stickers"><button aria-pressed={!s.sticker} onClick={() => patch({ sticker: "" })}>{t("Yok")}</button>{STICKERS.map((e) => <button key={e} aria-label={t("Çıkartma ") + e} aria-pressed={s.sticker === e} onClick={() => patch({ sticker: e })}><Emo e={e} /></button>)}</div>
      </div>
      <div className="field"><span>{t("Giriş animasyonu")}</span>
        <div className="chips">{(Object.keys(ANIM_NAMES) as Anim[]).filter((a) => s.kind !== "page" || a !== "type").map((a) => <button key={a} aria-pressed={s.anim === a} onClick={() => { patch({ anim: a }); again(); }}>{ANIM_NAMES[a]}</button>)}</div>
      </div>
      <div className="field"><span>{t("Efekt")}</span>
        <div className="chips">{(Object.keys(FX_NAMES) as Fx[]).map((f) => <button key={f} aria-pressed={s.fx === f} onClick={() => { patch({ fx: f }); again(); }}><Emo e={FX_ICON[f]} />{FX_NAMES[f]}</button>)}</div>
      </div>
      <button className="link" onClick={() => applyAll({ anim: s.anim, fx: s.fx })}>{t("Bu animasyonu ve efekti bütün slaytlara uygula")}</button>
      </>}

      {part === "sahne" && <>
      <div className="field"><span>{t("Açılış sesi")}</span>
        <div className="chips"><button aria-pressed={!s.sound} onClick={() => patch({ sound: undefined })}>{t("Yok")}</button>{SLIDE_SOUNDS.map((x) => <button key={x.id} aria-pressed={s.sound === x.id} onClick={() => { unlock(); playSound(x.id); patch({ sound: x.id }); }}><Emo e={x.emoji} />{x.name}</button>)}</div>
      </div>
      <label className="field"><span>{t("Notun (yalnızca senin telefonunda görünür)")}</span><textarea rows={3} maxLength={400} placeholder={t("Burada Mert'in arabayı çarptığını anlat")} value={s.note || ""} onChange={(e) => patch({ note: e.target.value })} /></label>
      </>}

      {total > 1 && <div className="sform-nav">
        <button className="btn ghost" disabled={at === 0} onClick={() => step(-1)}>{t("Önceki")}</button>
        {at < total - 1 ? <button className="btn" onClick={() => step(1)}>{t("Sonraki slayt")}</button> : <button className="btn" onClick={close}>{t("Tamam")}</button>}
      </div>}
    </div>
  );
}

function GuessForm({ g, set }: { g?: GuessQ; set: (g?: GuessQ) => void }) {
  if (!g) return (
    <button className="start s4 slim" onClick={() => set({ q: "", options: ["", "", ""], answer: 0 })}>
      <Emo e="cay-sus" /><strong>{t("Tahmin sorusu ekle")}</strong><span>{t("Sen sahneye çıkmadan herkes senin hakkında tahmin yapar.")}</span>
    </button>
  );
  const filled = g.q && g.options.filter(Boolean).length >= 2 && g.options[g.answer];
  return (
    <section className="card guess-form">
      <header><h3>{t("Tahmin sorusu")}</h3><button className="link" onClick={() => set(undefined)}>{t("Kaldır")}</button></header>
      <label className="field"><span>{t("Soru")}</span><input maxLength={120} placeholder={t("Bu yıl kaç kere ev taşıdım?")} value={g.q} onChange={(e) => set({ ...g, q: e.target.value })} /></label>
      <div className="field"><span>{t("Şıklar (doğru olanı işaretle)")}</span>
        {g.options.map((o, i) => (
          <div key={i} className="opt">
            <input type="radio" name="dogru" checked={g.answer === i} onChange={() => set({ ...g, answer: i })} aria-label={t("{0}. şık doğru", i + 1)} />
            <input maxLength={40} aria-label={t("{0}. şık", i + 1)} value={o} onChange={(e) => set({ ...g, options: g.options.map((x, j) => (j === i ? e.target.value : x)) })} />
          </div>
        ))}
        {g.options.length < 4 && <button className="link" onClick={() => set({ ...g, options: [...g.options, ""] })}>{t("Şık ekle")}</button>}
      </div>
      {!filled && <small>{t("Soruyu, en az iki şıkkı ve doğru cevabı doldurunca yayına girer.")}</small>}
    </section>
  );
}
