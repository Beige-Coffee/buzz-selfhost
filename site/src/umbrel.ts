// Buzz on Umbrel (umbrel/index.html): the guide's look, with its own walkthrough.
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/inter/opsz-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "./styles/tokens.css";
import "./styles/main.css";
import "./styles/overhaul.css";
import "./styles/umbrel.css";
import { inject } from "@vercel/analytics";
import { SVG_DEFS } from "./defs";
import { mountHeader, mountReveal } from "./lib/page";
import { mountUmbrelWalk } from "./scenes/umbrelwalk";

document.body.insertAdjacentHTML("afterbegin", SVG_DEFS);
document.querySelectorAll<HTMLElement>('[data-widget="umbrelwalk"]').forEach(mountUmbrelWalk);
mountHeader();
mountReveal();

// Moderation's "?" on the option cards: hover shows it, and a tap or click keeps it open until the next one
const closeTips = (except?: Element | null) =>
  document.querySelectorAll(".um-qw.open").forEach((w) => {
    if (w === except) return;
    w.classList.remove("open");
    w.querySelector(".um-q")?.setAttribute("aria-expanded", "false");
  });
document.addEventListener("click", (e) => {
  const q = (e.target as HTMLElement).closest<HTMLButtonElement>(".um-q");
  closeTips(q?.parentElement);
  if (q) q.setAttribute("aria-expanded", String(q.parentElement!.classList.toggle("open")));
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeTips();
});
// page views for Vercel Web Analytics (no cookies), only on the deployed site
if (import.meta.env.PROD) inject();
