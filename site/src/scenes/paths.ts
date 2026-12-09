import { getValues, onValues, setValues, trackHash, trackOf, type Path, type Track } from "../lib/values";
import { mountDecide } from "./decide";

/** The paths that can run on a private network, tested end to end. */
type Switchable = "vps" | "cvm" | "own" | "k8s";
const SWITCHABLE: Path[] = ["vps", "cvm", "own", "k8s"];

interface Option {
  k: Path;
  kind: string;
  name: string;
  line: string;
  /** why a private network isn't offered here, shown in place of the switch */
  publicOnly?: string;
}

const OPTIONS: Option[] = [
  { k: "vps", kind: "Rent", name: "A VPS", line: "A rented Linux server. Buzz runs on it with Docker Compose." },
  {
    k: "cvm",
    kind: "Rent, sealed",
    name: "A confidential VM",
    line: "A rented server that encrypts its memory and disk, so the host can't read them.",
  },
  { k: "own", kind: "Own", name: "Your hardware", line: "A Linux machine you own, like a mini PC. Same Docker Compose setup as a VPS." },
  { k: "k8s", kind: "Cluster", name: "Kubernetes", line: "For teams that already run a cluster. Installs with Block's Helm chart." },
];

const PUBLIC = "public URL, members only";

/** A card's setups: a local test isn't one, it has its own line under the cards. */
type CardTrack = Exclude<Track, "practice">;

/** What each pick means, for every card's setup: shown in its card, and the reach line under the switch. */
const FACTS: Record<CardTrack, { reach: string; facts: [string, string][] }> = {
  vps: {
    reach: `Off: ${PUBLIC}`,
    facts: [
      ["Relay key", "On your server"],
      ["Best for", "Most teams. Your data stays on a server you control"],
      ["Cost a month", "About $24, plus a domain"],
      ["Tradeoff", "Your host can read your data"],
    ],
  },
  "vps-private": {
    reach: "On: only devices on your Tailscale network",
    facts: [
      ["Relay key", "On your server"],
      ["Best for", "Teams with sensitive work that want nothing open to the internet"],
      ["Cost a month", "About $24"],
      ["Tradeoff", "Your host can read your data"],
    ],
  },
  "own-public": {
    reach: `Off: ${PUBLIC}`,
    facts: [
      ["Relay key", "On your machine"],
      ["Best for", "Teams that want full control, with data on hardware they own"],
      ["Cost a month", "Power, plus a domain"],
      ["Tradeoff", "Power, network and disks are yours"],
    ],
  },
  "own-private": {
    reach: "On: only devices on your Tailscale network",
    facts: [
      ["Relay key", "On your machine"],
      ["Best for", "Teams that want their data on hardware they own, with nothing public"],
      ["Cost a month", "Power"],
      ["Tradeoff", "Power, network and disks are yours"],
    ],
  },
  k8s: {
    reach: `Off: ${PUBLIC}`,
    facts: [
      ["Relay key", "In a Kubernetes Secret"],
      ["Best for", "Teams that already run Kubernetes"],
      ["Cost a month", "About $3.40 for volumes, plus your cluster"],
      ["Tradeoff", "You restore backups with your own tools"],
    ],
  },
  cvm: {
    reach: `Off: ${PUBLIC}`,
    facts: [
      ["Relay key", "Sealed in the VM"],
      ["Best for", "Teams that rent, and don't want the host to read their data"],
      ["Cost a month", "About $87, plus a domain"],
      ["Tradeoff", "No SSH or backups yet"],
    ],
  },
  "cvm-private": {
    reach: "On: only devices on your Tailscale network",
    facts: [
      ["Relay key", "Sealed in the VM"],
      ["Best for", "Teams that rent, want nothing public, and don't want the host to read their data"],
      ["Cost a month", "About $87"],
      ["Tradeoff", "No SSH or backups yet"],
    ],
  },
  "k8s-private": {
    reach: "On: only devices on your Tailscale network",
    facts: [
      ["Relay key", "In a Kubernetes Secret"],
      ["Best for", "Teams that already run Kubernetes and want nothing public"],
      ["Cost a month", "About $3.40 for volumes, plus your cluster"],
      ["Tradeoff", "Phones can't pair on this setup yet"],
    ],
  },
};

const LOCK = `<svg class="lock" viewBox="0 0 20 20" aria-hidden="true"><path class="shackle" d="M6.5 9V6.6a3.5 3.5 0 0 1 7 0V9" /><rect x="4" y="9" width="12" height="8.5" rx="2.4" /></svg>`;
const GLOBE = `<svg class="globe" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M3 10h14M10 3c2 2.1 2.9 4.4 2.9 7s-.9 4.9-2.9 7c-2-2.1-2.9-4.4-2.9-7S8 5.1 10 3z" /></svg>`;

/** What a private network is, behind the question mark on every card. Tailscale's prices: tailscale.com/pricing, 2026-11-06. */
const tip = (k: Path) => `<span class="pa-qw">
    <button type="button" class="pa-q" aria-label="What's a private network?" aria-expanded="false" aria-controls="pa-tip-${k}">?</button>
    <span class="pa-tip" id="pa-tip-${k}">
      <b>Private network</b>
      <span class="pa-tip-row"><i>What it is</i>A VPN for your team. The relay has no public address, so only devices on the VPN can reach it. This guide uses Tailscale. It's free for non-commercial use, up to 6 people; a company pays for each person, $8 a month on Standard.</span>
      <span class="pa-tip-row"><i>Why use it</i>No open ports, and no domain to buy.</span>
      <span class="pa-tip-row"><i>Tradeoff</i>Every device that uses Buzz needs Tailscale, including phones and agents.</span>
    </span>
  </span>`;

/** What the relay key is, behind the icon beside "Relay key". BUZZ_RELAY_PRIVATE_KEY in Buzz's compose .env. */
const keyTip = (k: Path) => `<span class="pa-qw pa-qw-key">
    <button type="button" class="pa-q" aria-label="What's the relay key?" aria-expanded="false" aria-controls="pa-key-${k}">?</button>
    <span class="pa-tip" id="pa-key-${k}">
      <b>Relay key</b>
      <span class="pa-tip-row">The private key your relay signs its own events with, such as workflow messages and channel changes. Back it up and keep it secret: anyone with it can sign as your relay.</span>
      <button type="button" class="pa-tip-go" data-open="relay-key">What's a relay key? ↓</button>
    </span>
  </span>`;

/**
 * What a confidential VM gives up, behind the icon beside its "Tradeoff", as confidential-vm.md says.
 * Phala tests, 2026-12-09; TEE.fail, October 2025. On a private network, Tailscale's row comes first.
 */
const giveTip = (k: Path, t: CardTrack) => `<span class="pa-qw pa-qw-key pa-qw-give">
    <button type="button" class="pa-q" aria-label="What does a confidential VM give up?" aria-expanded="false" aria-controls="pa-give-${k}">?</button>
    <span class="pa-tip" id="pa-give-${k}">
      <b>What you give up</b>
      ${t === "cvm-private" ? `<span class="pa-tip-row"><i>Tailscale</i>Every member runs it, phones included. The Tailscale name is the community's address for good.</span>` : ""}
      <span class="pa-tip-row"><i>No way in</i>No SSH, and logs stay off, because turning them on publishes them.</span>
      <span class="pa-tip-row"><i>No backups</i>Nothing copies the data out. Deleting the server deletes the community, and an upgrade can't be undone.</span>
      <span class="pa-tip-row"><i>Trust</i>You trust Intel's chip and Phala's key service. It isn't built to stop someone with physical access.</span>
      <a class="pa-tip-go" href="#operations" data-q-link="read">Who can read your messages? ↓</a>
    </span>
  </span>`;

const net = (o: Option) => `
  <div class="pa-net${o.publicOnly ? " is-fixed" : ""}"${o.publicOnly ? "" : ` data-net="${o.k}"`}>
    <span class="pa-net-i">${o.publicOnly ? GLOBE : LOCK}</span>
    <span class="pa-net-t"><span class="pa-net-k">Private network${tip(o.k)}</span><span class="pa-net-v" data-net-v></span></span>
    ${o.publicOnly ? "" : `<button type="button" class="pa-switch" role="switch" aria-checked="false" data-private="${o.k}" aria-label="Private network for ${o.name}"><i></i></button>`}
  </div>`;

export function mountPaths(host: HTMLElement): void {
  host.classList.add("paths");
  host.innerHTML = `
    <div class="dh"></div>
    <div class="pa-grid" role="group" aria-label="Where to run Buzz">
      ${OPTIONS.map(
        (o) => `<div class="pa-card" data-card="${o.k}">
          <button type="button" class="pa-pick" data-pick="${o.k}" aria-pressed="false">
            <span class="pa-kind">${o.kind}</span>
            <b>${o.name}</b>
            <span class="pa-line">${o.line}</span>
          </button>
          <dl class="pa-dl" data-dl></dl>
          ${net(o)}
        </div>`,
      ).join("")}
    </div>
    <p class="pa-local"><button type="button" class="pa-local-go" data-local aria-pressed="false">Try a local test first</button> on this computer, with your agent: it's free, and only you can reach it. A server starts a new community; you can reuse your identity.</p>
    <p class="pa-local pa-umbrel"><a class="pa-local-go" href="umbrel/">Have an Umbrel?</a> Install Buzz Relay from Umbrel's App Store, and its setup page walks you through the rest. You don't need an agent or a terminal.</p>`;

  // Each card keeps its own switch, so a private VPS and a public machine can sit side by side.
  // The picked card's switch is the page's choice. Your hardware starts private, as decisions.md's
  // "Where to run it" says: reaching a home server publicly needs port forwarding, which CGNAT can block.
  const v0 = getValues();
  const start = v0.reach === "private";
  const priv: Record<Switchable, boolean> = { vps: start, cvm: start, own: v0.path === "own" ? start : true, k8s: start };

  /** The setup a card shows: its own switch decides. */
  const cardTrack = (k: Path): CardTrack => {
    if (k === "cvm") return priv.cvm ? "cvm-private" : "cvm";
    if (k === "own") return priv.own ? "own-private" : "own-public";
    if (k === "k8s") return priv.k8s ? "k8s-private" : "k8s";
    return priv.vps ? "vps-private" : "vps";
  };

  const sync = () => {
    const v = getValues();
    const t = trackOf();
    if (t !== "practice" && SWITCHABLE.includes(v.path)) priv[v.path as Switchable] = v.reach === "private";
    // a local test marks its line, not the Your hardware card
    const local = t === "practice";
    host.querySelector(".pa-local")!.classList.toggle("sel", local);
    host.querySelector("[data-local]")!.setAttribute("aria-pressed", String(local));
    host.querySelectorAll<HTMLElement>(".pa-card").forEach((card) => {
      const k = card.dataset.card as Path;
      const on = v.path === k && !local;
      card.classList.toggle("sel", on);
      card.querySelector(".pa-pick")!.setAttribute("aria-pressed", String(on));
      const ct = cardTrack(k);
      const f = FACTS[ct];
      card.querySelector<HTMLElement>("[data-dl]")!.innerHTML = f.facts
        .map(([dt, dd]) => {
          const icon = dt === "Relay key" ? keyTip(k) : dt === "Tradeoff" && k === "cvm" ? giveTip(k, ct) : "";
          return `<div${dt === "Tradeoff" ? ' class="pa-trade"' : ""}><dt>${dt}${icon}</dt><dd>${dd}</dd></div>`;
        })
        .join("");
      card.querySelector<HTMLElement>("[data-net-v]")!.textContent = f.reach;
      const sw = card.querySelector<HTMLButtonElement>(".pa-switch");
      if (!sw) return;
      const p = priv[k as Switchable];
      card.classList.toggle("is-private", p);
      sw.setAttribute("aria-checked", String(p));
    });
  };

  const remember = () => {
    try {
      history.replaceState(null, "", `#${trackHash(trackOf())}`);
    } catch {
      /* ignore */
    }
  };

  const closeTips = (except?: Element) =>
    host.querySelectorAll(".pa-qw.open").forEach((w) => {
      if (w === except) return;
      w.classList.remove("open");
      w.querySelector(".pa-q")!.setAttribute("aria-expanded", "false");
    });

  host.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    // the question mark opens its note; a tap anywhere else closes it
    const q = t.closest<HTMLButtonElement>(".pa-q");
    if (q) {
      const w = q.closest(".pa-qw")!;
      closeTips(w);
      const open = w.classList.toggle("open");
      q.setAttribute("aria-expanded", String(open));
      return;
    }
    if (t.closest(".pa-tip")) return;
    closeTips();
    const row = t.closest<HTMLElement>(".pa-net[data-net]");
    if (row) {
      const k = row.dataset.net as Switchable;
      priv[k] = !priv[k];
      setValues({ path: k, ownMode: "public", reach: priv[k] ? "private" : "public" });
      remember();
      return;
    }
    if (t.closest("[data-local]")) {
      setValues({ path: "own", ownMode: "practice" });
      remember();
      return;
    }
    const pick = t.closest<HTMLButtonElement>("[data-pick]");
    if (pick) {
      const k = pick.dataset.pick as Path;
      setValues(SWITCHABLE.includes(k) ? { path: k, ownMode: "public", reach: priv[k as Switchable] ? "private" : "public" } : { path: k });
      remember();
    }
  });
  document.addEventListener("click", (e) => {
    if (!host.contains(e.target as Node)) closeTips();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeTips();
  });
  mountDecide(host.querySelector<HTMLElement>(".dh")!);
  sync();
  onValues(sync);
}
