import { MODES, stepsFor, type Mode, type Step } from "../data/umbrel";

/** The screenshots, by name, hashed by Vite. */
const FILES = import.meta.glob<string>("../assets/umbrel/*.webp", { eager: true, query: "?url", import: "default" });
const url = (name: string) => FILES[`../assets/umbrel/${name}.webp`] ?? "";

/** Each screenshot's size in CSS pixels (the files are 2x), written by build/umbrel-shots/crop.py, so the page keeps
 * its place before one loads. */
const SIZE: Record<string, [number, number]> =
  Object.values(import.meta.glob<Record<string, [number, number]>>("../assets/umbrel/sizes.json", { eager: true, import: "default" }))[0] ?? {};

/** The hash for each option, which the option cards link to. */
export const HASH: Record<Mode, string> = { domain: "own-domain", funnel: "free-tailscale-address", private: "private-tailscale-network" };
const modeOfHash = (h: string): Mode | undefined => MODES.find((m) => HASH[m.k] === h.replace(/^#/, ""))?.k;

const ARROW_L = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3.5M7.5 4l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ARROW_R = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * The walkthrough: a tab per option, the steps down the left, and one step at a time on the right with its
 * screenshot, Previous and Next. On a phone the list folds away and a bar shows how far along you are.
 */
export function mountUmbrelWalk(host: HTMLElement): void {
  let mode: Mode = modeOfHash(location.hash) ?? "funnel";
  let at = 0;
  let steps: Step[] = stepsFor(mode);

  host.classList.add("uw");
  host.innerHTML = `
    <div class="uw-tabs" role="tablist" aria-label="How members reach your community">
      ${MODES.map((m) => `<button type="button" role="tab" data-mode="${m.k}" aria-controls="uw-panel"><span class="uw-tab-l">${m.name}</span><span class="uw-tab-s">${m.short}</span></button>`).join("")}
    </div>
    <div class="uw-body" id="uw-panel" role="tabpanel">
      <nav class="uw-list" aria-label="Steps"></nav>
      <div class="uw-pane">
        <div class="uw-bar" aria-hidden="true"></div>
        <p class="uw-kicker"></p>
        <h3 class="uw-title" tabindex="-1"></h3>
        <p class="uw-text"></p>
        <p class="uw-note"></p>
        <div class="uw-nav">
          <button type="button" class="uw-prev" aria-label="Previous step">${ARROW_L}<span>Previous</span></button>
          <button type="button" class="uw-next" aria-label="Next step"><span>Next</span>${ARROW_R}</button>
        </div>
        <figure class="uw-shot"><a class="uw-zoom" target="_blank" rel="noopener" title="Open the screenshot full size"><img alt="" decoding="async"></a></figure>
        <p class="uw-tap">Tap the screenshot to see it full size.</p>
        <p class="vh uw-said" aria-live="polite"></p>
      </div>
    </div>`;

  const $ = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const list = $(".uw-list");
  const img = $<HTMLImageElement>(".uw-shot img");
  const shot = $(".uw-shot");
  const bar = $(".uw-bar");

  const preload = (i: number) => {
    const s = steps[i];
    if (s) new Image().src = url(s.img);
  };

  const drawList = () => {
    let part = "";
    list.innerHTML = steps
      .map((s, i) => {
        const head = s.part !== part ? `<p class="uw-part">${(part = s.part)}</p>` : "";
        return `${head}<button type="button" class="uw-item" data-i="${i}"><span class="uw-n">${i + 1}</span><span class="uw-t">${s.title}${s.optional ? ` <i>Optional</i>` : ""}</span></button>`;
      })
      .join("");
    bar.innerHTML = steps.map(() => "<i></i>").join("");
  };

  const show = (i: number, focus = false) => {
    at = Math.max(0, Math.min(steps.length - 1, i));
    const s = steps[at];
    $(".uw-kicker").textContent = `Step ${at + 1} of ${steps.length} · ${s.part}${s.optional ? " · Optional" : ""}`;
    $(".uw-title").innerHTML = s.title;
    $(".uw-text").innerHTML = s.text;
    const note = $(".uw-note");
    note.innerHTML = s.note ?? "";
    note.hidden = !s.note;
    const [w, h] = SIZE[s.img] ?? [700, 440];
    shot.classList.add("swap");
    img.onload = () => shot.classList.remove("swap");
    img.width = w;
    img.height = h;
    // never larger than the page it shows, so a small dialog keeps its own size
    img.style.maxWidth = `min(100%, ${w}px)`;
    img.alt = s.alt;
    img.src = url(s.img);
    $<HTMLAnchorElement>(".uw-zoom").href = url(s.img);
    if (img.complete) shot.classList.remove("swap");
    shot.classList.toggle("wide", w > 760);
    list.querySelectorAll<HTMLElement>(".uw-item").forEach((b, k) => {
      b.classList.toggle("on", k === at);
      b.classList.toggle("done", k < at);
      if (k === at) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    bar.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k <= at));
    $<HTMLButtonElement>(".uw-prev").disabled = at === 0;
    const next = $<HTMLButtonElement>(".uw-next");
    next.disabled = at === steps.length - 1;
    next.querySelector("span")!.textContent = at === steps.length - 1 ? "Done" : "Next";
    $(".uw-said").textContent = `Step ${at + 1} of ${steps.length}: ${s.title.replace(/<[^>]+>/g, "")}`;
    preload(at + 1);
    preload(at - 1);
    if (focus) $(".uw-title").focus({ preventScroll: true });
  };

  const choose = (m: Mode, keepStep = true) => {
    const title = steps[at]?.title;
    mode = m;
    steps = stepsFor(m);
    host.querySelectorAll<HTMLButtonElement>("[role=tab]").forEach((t) => {
      const on = t.dataset.mode === m;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    drawList();
    // stay on the same step where the option has it, else on the same number
    const same = keepStep ? steps.findIndex((s) => s.title === title) : -1;
    show(same >= 0 ? same : keepStep ? at : 0);
  };

  /** Brings the walkthrough's top into view, under the sticky header. */
  const reveal = () => {
    const top = host.getBoundingClientRect().top + scrollY - 76;
    if (Math.abs(scrollY - top) > 4) scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  host.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    const tab = t.closest<HTMLButtonElement>("[role=tab]");
    if (tab) {
      choose(tab.dataset.mode as Mode);
      try {
        history.replaceState(null, "", `#${HASH[mode]}`);
      } catch {
        /* ignore */
      }
      return;
    }
    const item = t.closest<HTMLButtonElement>(".uw-item");
    if (item) return show(Number(item.dataset.i), true);
    // Previous and Next keep the step's top in view, so the screenshot under it never pushes the buttons away
    if (t.closest(".uw-prev")) show(at - 1);
    if (t.closest(".uw-next")) show(at + 1);
    if (t.closest(".uw-prev, .uw-next") && host.getBoundingClientRect().top < 0) reveal();
  });

  // arrows move between tabs on the tab list, and between steps anywhere else in the walkthrough
  host.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const t = e.target as HTMLElement;
    if (t.matches("input, textarea, select")) return;
    const d = e.key === "ArrowLeft" ? -1 : 1;
    if (t.closest("[role=tablist]")) {
      const i = (MODES.findIndex((m) => m.k === mode) + d + MODES.length) % MODES.length;
      choose(MODES[i].k);
      host.querySelector<HTMLButtonElement>(`[data-mode="${MODES[i].k}"]`)!.focus();
    } else {
      show(at + d);
    }
    e.preventDefault();
  });

  // the option cards and any link to an option's hash open its walkthrough at the first step
  const fromHash = () => {
    const m = modeOfHash(location.hash);
    if (!m) return;
    choose(m, false);
    reveal();
  };
  addEventListener("hashchange", fromHash);
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
    if (!a || host.contains(a)) return;
    const m = modeOfHash(a.getAttribute("href") ?? "");
    // the same hash again doesn't fire hashchange, so handle the click itself
    if (m && location.hash === a.getAttribute("href")) {
      e.preventDefault();
      choose(m, false);
      reveal();
    }
  });

  choose(mode, false);
  if (modeOfHash(location.hash)) requestAnimationFrame(reveal);
}
