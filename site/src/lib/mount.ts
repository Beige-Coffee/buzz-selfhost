import { mountStory } from "../scenes/story";
import { mountPaths } from "../scenes/paths";
import { mountPanel } from "../scenes/panel";
import { mountSetup } from "../scenes/setup";
import { mountAgent } from "../scenes/agent";
import { mountRelayKey } from "../scenes/relaykey";
import { mountSecurity } from "../scenes/security";
import { mountChecked } from "../scenes/checked";
import { mountFaq } from "../scenes/faq";
import { mountAsk } from "../scenes/ask";
import { mountCloud } from "../scenes/cloud";

const registry: Record<string, (el: HTMLElement) => void> = {
  story: mountStory,
  security: mountSecurity,
  checked: mountChecked,
  paths: mountPaths,
  panel: mountPanel,
  setup: mountSetup,
  agent: mountAgent,
  relaykey: mountRelayKey,
  faq: mountFaq,
  ask: mountAsk,
  cloud: mountCloud,
};

/** The footer's lists start folded on a phone, open everywhere else. */
export function mountFooter(): void {
  const narrow = matchMedia("(max-width: 640px)").matches;
  document.querySelectorAll<HTMLDetailsElement>("details.ft-col").forEach((d) => (d.open = !narrow));
}

export function mountWidgets(): void {
  document.querySelectorAll<HTMLElement>("[data-widget]").forEach((el) => {
    const mount = registry[el.dataset.widget ?? ""];
    if (mount) mount(el);
  });
}

export { mountHeader, mountReveal } from "./page";
