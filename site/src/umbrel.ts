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
// page views for Vercel Web Analytics (no cookies), only on the deployed site
if (import.meta.env.PROD) inject();
