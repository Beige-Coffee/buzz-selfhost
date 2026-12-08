import leo from "../assets/avatars/leo.svg";
import maya from "../assets/avatars/maya.svg";
// the marks Buzz shows for the Claude and Builderlab harnesses (block/buzz-app src/shared/design-system/icons/HarnessLogos.tsx, claude.png)
import claudeMark from "../assets/harness/claude.png";
import { joinCard } from "./joinmock";
import { BUZZ_ROBOT, TABLER } from "./tabler";

export const CLAUDE_MARK = `<img class="ax-mark" src="${claudeMark}" alt="">`;
export const MK_BL = `<span class="as-mk bl">B</span>`;

/**
 * Managing people, as click-throughs of Buzz 1.0's own screens, in light mode: three flows, each
 * starting from the profile menu. Drawn from block/buzz-app: the window as Buzz 1.0.14 draws it, with no
 * dock (src/app/shell/AppShell.tsx, presentation.ts, ProfileButton.tsx, NewMenu.tsx,
 * src/features/communities/CommunityPicker.tsx, src/shared/styles/globals.css), Settings
 * (src/app/settings-sections.ts), and Membership as v1.0.5 draws it: its Members and Invite tabs, the
 * Invite tab's link, code and choices, the row menu and the confirmations
 * (src/bundled/moderation/CommunityAdmin.tsx, api.ts allowedActions). Since v1.0.1 there is no Add
 * directly (moderation/features.ts), so an npub is added on the server. First run's Join a community is
 * joinmock.ts. Icons are Buzz's own: Tabler's outline set, and its robot for agents. Names are
 * illustrative.
 */

const HOST = "buzz.yourteam.org";
const LINK = `https://${HOST}/invite/v2.nOvr6DwA6uV77rW3`;
export const ti = (name: string) => `<svg class="tb-i" viewBox="0 0 24 24" aria-hidden="true">${name === "robot" ? BUZZ_ROBOT : TABLER[name]}</svg>`;
const ring = (on: boolean) => (on ? " hot" : "");

/* ── the app: a header with Search and, at its right, the community button and your profile picture; one white sheet below ── */
export const CURSOR = `<svg class="mb-cursor" viewBox="0 0 16 20" aria-hidden="true"><path d="M1 1v15l4.2-3.9 2.7 6.2 2.6-1.1-2.7-6.1H14z"/></svg>`;
type Page = "messages" | "agents";
/**
 * The sidebar as Buzz 1.0.14 draws it: a column of cards on the sheet, in its default order, Plugins,
 * Solo, Favorites, Team and Direct messages (src/features/relay/sidebar-preferences.ts
 * workspaceSectionOrder, src/bundled/channels/sidebar-sections.ts). Plugins lists the plugins that are
 * on, Activity first; only Activity and Agents are drawn, to fit. Team lists the channels. A card with
 * nothing in it still shows its title, and a card's fold mark shows only under the pointer. The round
 * New button floats over the sidebar's bottom-left corner (src/bundled/channels/MessagesSidebar.module.css).
 * A plugin's page, such as Agents, keeps this sidebar with its row picked (src/app/shell/presentation.ts).
 */
export const sidebar = (open = "release", dms = "", page: Page = "messages") => `<div class="mb-side">
  <div class="mb-card"><p class="mb-side-s">Plugins</p><p class="mb-srow">${ti("bell")}Activity</p><p class="mb-srow${page === "agents" ? " on" : ""}">${ti("robot")}Agents</p></div>
  <div class="mb-card"><p class="mb-side-s">Solo</p></div>
  <div class="mb-card"><p class="mb-side-s">${ti("star-filled")}Favorites</p></div>
  <div class="mb-card"><p class="mb-side-s">Team</p>${["general", "release"].map((c) => `<p class="mb-srow${c === open ? " on" : ""}">${ti("hash")}${c}</p>`).join("")}</div>
  <div class="mb-card"><p class="mb-side-s">Direct messages</p>${dms}</div>
  <span class="mb-new">${ti("plus")}</span>
</div>`;
const SIDE = sidebar();
const AGENTS_SIDE = sidebar("", "", "agents");
/** An open channel, sketched: its members and name, as one button (ChannelHeaderIdentity.tsx), then messages. */
const CHANNEL = `<p class="mb-chan"><span class="mb-stack"><img src="${maya}" alt=""><img src="${leo}" alt=""></span>release</p><span></span><span></span><span class="short"></span>`;
/**
 * Buzz 1.0.14's window: across the top, the sidebar toggle, back and forward, Search, then the community
 * button and your profile picture at the right; below, one white sheet from edge to edge, with the
 * sidebar's cards on it and the page beside them.
 */
export const app = (page: Page, main: string, over = "", side = page === "agents" ? AGENTS_SIDE : SIDE) => `<div class="mb-app">
  <div class="mb-hd">
    <div class="b1-lights" aria-hidden="true"><i></i><i></i><i></i></div>
    <span class="mb-hd-nav">${ti("layout-sidebar")}${ti("arrow-left")}<i>${ti("arrow-right")}</i></span>
    <span class="mb-find">${ti("search")}Search<kbd>⌘K</kbd></span>
    <span class="mb-hd-end"><span class="mb-comm">B</span><span class="mb-me"><img src="${maya}" alt=""><i></i></span></span>
  </div>
  <div class="mb-panel">${side}<div class="mb-main">${main}</div></div>
  ${over}
</div>`;

/* ── the profile menu: it opens beside your profile picture, at the top right ── */
const MENU = `<div class="mb-pmenu">
  <div class="mb-pm-head"><span class="mb-pm-av"><img src="${maya}" alt=""><i></i></span><span><b>Maya</b><em>Online</em></span></div>
  <p class="mb-pm-status">${ti("mood-smile")}Set a status</p>
  <hr>
  <p>${ti("device-desktop")}Appearance<span class="mb-pm-more">${ti("chevron-right")}</span></p>
  <p>${ti("layout-grid")}Plugins</p>
  <p class="mb-pm-set">${ti("settings")}Settings</p>
  <hr>
  <p>${ti("message-circle")}Send feedback</p>
</div>`;
const open = app("messages", CHANNEL, MENU + CURSOR);

/* ── Settings, over the app ── */
const COMMUNITY: [string, string][] = [["user", "Profile"], ["settings", "Local settings"], ["mood-smile", "Custom emoji"], ["device-mobile", "Mobile app"], ["logout", "Leave or remove"]];
const ADMIN: [string, string][] = [["users", "Membership"]];
const BUZZ: [string, string][] = [["shield", "Identity"], ["lock", "Security"], ["palette", "Appearance"], ["bell", "Notifications"], ["keyboard", "Shortcuts"], ["robot", "Agent setup"]];
/** Settings' left column: groups of icon and label, with one item open; a community's Settings start with its address. */
export const settingsNav = (groups: [string, [string, string][]][], open: string, host = "") => `<nav class="mb-nav-col">
  ${host ? `<p class="mb-nav-host"><span>${host[0].toUpperCase()}</span>${host}</p>` : ""}
  ${groups.map(([group, items]) => `<p class="mb-nav-g">${group}</p>${items.map(([icon, label]) => `<p class="mb-nav-i${label === open ? " on" : ""}">${ti(icon)}${label}</p>`).join("")}`).join("")}
</nav>`;
/** A community's Settings column, opened at one item. Community admin shows for the owner and admins only. */
export const communityNav = (open: string, admin = true) =>
  settingsNav([["Community", COMMUNITY], ...(admin ? ([["Community admin", ADMIN]] as [string, [string, string][]][]) : []), ["Buzz", BUZZ]], open, HOST);
const nav = communityNav("Membership");

type Spot = "invite" | "dots" | "make-admin" | "remove" | "";
const pic = (src: string) => `<img src="${src}" alt="">`;
/**
 * A member's row as Buzz 1.0.5 lists it (captured 2026-11-23): picture, "name · npub…", the owner's crown,
 * then the role on the right. The … menu shows only on the row under the pointer.
 */
const row = (av: string, name: string, npub: string, role: string, badge: string, hover: boolean, spot: Spot) =>
  `<div class="mb-row${hover ? " hover" : ""}"><span class="mb-av">${av}</span><span class="mb-who"><b>${name} · ${npub}${badge}</b></span>${
    hover ? `<span class="mb-dots${spot === "dots" ? " hot" : spot === "make-admin" || spot === "remove" ? " open" : ""}">${ti("dots")}</span>` : ""
  }<small class="mb-role">${role}</small></div>`;
/**
 * Membership's tabs, underlined: Members, Invite, which makes a link as soon as it opens, and Links (Buzz 1.0.9
 * and later, block/buzz-app#3910), which lists and revokes links on a relay newer than 0.3.0. Add directly
 * stays hidden (DIRECT_MEMBER_ADD_ENABLED is false in 1.0.14's src/bundled/moderation/features.ts).
 */
const tabs = (on: "members" | "invite", spot: Spot) =>
  `<p class="mb-utabs"><span class="${on === "members" ? "on" : ""}">Members</span><span class="${on === "invite" ? "on" : ""}${ring(spot === "invite")}">Invite</span><span>Links</span></p>`;
const head = (on: "members" | "invite", spot: Spot) => `<h5>Membership</h5>
  <p class="mb-sub">Manage members and access to ${HOST}.</p>
  ${tabs(on, spot)}`;
const membership = (spot: Spot) => `<section class="mb-page">
  ${head("members", spot)}
  <p class="mb-search wide">${ti("search")}Search members</p>
  <p class="mb-count">Members · 3</p>
  <div class="mb-list">
    ${row(pic(maya), "Maya", "npub…8k3a", "Owner · You", ti("crown"), false, spot)}
    ${row("<i>S</i>", "Sam", "npub…r2dq", "Admin", ti("shield"), false, spot)}
    ${row(pic(leo), "Leo", "npub…7fwe", "Member", "", spot === "dots" || spot === "make-admin" || spot === "remove", spot)}
    ${spot === "make-admin" || spot === "remove" ? `<div class="mb-rmenu"><p class="${ring(spot === "make-admin")}">${ti("shield")}Make admin</p><p class="${ring(spot === "remove")}">${ti("minus")}Remove</p></div>` : ""}
  </div>
</section>`;
/** The use limit as the menu words it: No limit, or 1 use, 5 uses and so on. */
const usesLabel = (uses: string) => (/^\d+$/.test(uses) ? `${uses} ${uses === "1" ? "use" : "uses"}` : uses);
/** A QR code's look, not a working code: three corner squares and a fixed scatter of dots. */
export const QR = (() => {
  const n = 21;
  const finder = (x: number, y: number) => `<path d="M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z M${x + 2} ${y + 2}h3v3h-3z" fill-rule="evenodd"/>`;
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  let dots = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && (x * 7 + y * 13 + x * y) % 5 < 2) dots += `M${x} ${y}h1v1h-1z`;
  return `<svg class="mb-qr-code" viewBox="-1 -1 23 23" aria-hidden="true">${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}<path d="${dots}"/></svg>`;
})();
/**
 * The Invite tab as Buzz 1.0.5 shows it (captured 2026-11-23): the QR code with the bee in its middle, the
 * link with Copy link, then Expires after and Max uses (no limit, 1, 5, 10 or 25). Buzz 1.0.14 starts the
 * link at 30 days, where earlier releases started at 3 (CommunityAdmin.tsx), and offers 1, 3, 7 or 30 days or
 * Never expires (1.0.11 and later), which relay 0.3.0 can't make.
 */
const invitePage = (spot: "copy" | "", expiry: string, uses: string) => `<section class="mb-page">
  ${head("invite", "")}
  <div class="mb-inv">
    <div class="mb-qr"><div class="id-qr-box">${QR}<span class="id-qr-logo"><svg viewBox="0 0 466 309" aria-hidden="true"><use href="#bee"/></svg></span></div></div>
    <div class="mb-inv-r">
      <div class="mb-line"><span class="mb-in"><span class="mono">${LINK}</span><span class="mb-copy${ring(spot === "copy")}">Copy link</span></span></div>
      <div class="mb-grp">
        <p class="mb-opt">Expires after<span class="mb-choice${expiry === "30 days" ? "" : " set"}">${expiry}${ti("chevron-down")}</span></p>
        <p class="mb-opt">Max uses<span class="mb-choice${uses === "No limit" ? "" : " set"}">${usesLabel(uses)}${ti("chevron-down")}</span></p>
      </div>
    </div>
  </div>
</section>`;
/** Settings, a modal over the app: its column, a page, and anything open over it. */
export const settingsModal = (navHTML: string, page: string, over = "") => `<div class="mb-shade"></div>
<div class="mb-modal">
  <div class="mb-modal-h"><b>Settings</b><span class="mb-x">${ti("x")}</span></div>
  <div class="mb-modal-b">${navHTML}${page}</div>
  ${over}
</div>`;
export const settings = (spot: Spot, over = "") => settingsModal(nav, membership(spot), over);

/** Settings open at Membership's Invite tab, with a link set this way. */
export const invite = (spot: "copy" | "", expiry = "30 days", uses = "No limit") => settingsModal(nav, invitePage(spot, expiry, uses));

/* ── dialogs over Settings ── */
/** The confirmation as Buzz 1.0.5 shows it (captured 2026-11-23): name and npub in the title, a close button, Cancel and the action. */
export const confirm = (what: "admin" | "remove") => `<div class="mb-shade on-modal"></div>
<div class="mb-dlg small">
  <div class="mb-dlg-h"><b class="mb-alert-t">${what === "admin" ? "Make admin" : "Remove"}: Leo · npub…7fwe?</b><span class="mb-x">${ti("x")}</span></div>
  <p class="mb-sub">${what === "admin" ? "Admins can invite people and remove members." : "They lose access to this community until they are invited again."}</p>
  <div class="mb-alert-b"><span class="mb-btn">Cancel</span><span class="mb-btn hot ${what === "admin" ? "dark" : "pink"}">${what === "admin" ? "Make admin" : "Remove"}</span></div>
</div>`;

/** A new member's first run, after Join with an invite link, with the invite link pasted. */
const join = joinCard(`<span class="mono">${LINK}</span>`, true);

export interface Step {
  k: string;
  t: string;
  frame: string;
  loop?: boolean;
}
export interface Flow {
  id: string;
  label: string;
  /** Which device's screens the flow shows, when a click-through has a computer and a phone side. */
  view?: "computer" | "phone";
  steps: Step[];
}
const VIEWS = { computer: ["device-desktop", "On your computer"], phone: ["device-mobile", "On your phone"] } as const;
const OPEN: Step = {
  k: "Open Settings",
  t: "Press ⌘, on a Mac or Ctrl+, on Windows and Linux. You can also choose your profile picture at the top right of the window, then choose <b>Settings</b>.",
  frame: open,
  loop: true,
};
const MEMBERS = (spot: Spot, t: string): Step => ({ k: "Open Membership", t, frame: settings(spot) });

/**
 * Managing people, in three flows: an invite link, a role, removing someone. The FAQ shows the invite
 * link set the way it recommends (a short expiry and a use limit). Since v1.0.1 Buzz can't add an npub
 * itself: the FAQ sends that to the server.
 */
export const peopleFlows = (expiry = "30 days", uses = "No limit"): Flow[] => [
  {
    id: "link",
    label: "Invite with a link",
    steps: [
      OPEN,
      MEMBERS("invite", "Under <b>Community admin</b>, choose <b>Membership</b>. Then open the <b>Invite</b> tab. Only the owner and admins can see Membership."),
      {
        k: expiry === "30 days" ? "Copy the link" : "Set limits, then copy the link",
        t:
          expiry === "30 days"
            ? "Choose <b>Copy link</b> and send the link. Anyone who has it can join for 30 days, unless you pick 1, 3 or 7 days under <b>Expires after</b>. Any number of people can use it, unless you pick 1, 5, 10 or 25 uses under <b>Max uses</b>. Relay 0.3.0 can't make a link that never expires, or take a link back. To invite one person, pick 1 use."
            : `Set <b>Expires after</b> to <b>${expiry}</b> and <b>Max uses</b> to the number of people you expect. Then choose <b>Copy link</b> and send the link. When you opened the tab, Buzz already made a link that lasts 30 days and has no use limit. Each change you make creates another link. On relay 0.3.0 you can't take any of these links back, and <b>Revoke</b> on the <b>Links</b> tab fails there. Don't open this tab on a shared screen.`,
        frame: invite("copy", expiry, uses),
      },
      {
        k: "The new member joins",
        t: "On Buzz's first screen, they choose <b>Join with an invite link</b>, paste the link and choose <b>Continue</b>. Then they choose <b>Use an existing key</b> or <b>Sign in with Builderlab</b>. If they already use Buzz, they open the link and choose <b>Accept invite in Buzz</b>.",
        frame: join,
      },
    ],
  },
  {
    id: "role",
    label: "Change a role",
    steps: [
      OPEN,
      MEMBERS("dots", "Under <b>Community admin</b>, choose <b>Membership</b>. Then choose the <b>…</b> button on the person's row. The owner's row has no <b>…</b> button."),
      {
        k: "Pick the new role",
        t: "Choose <b>Make admin</b> to make a member an admin. Choose <b>Make member</b> to make an admin a regular member again. Only the owner can change roles.",
        frame: settings("make-admin"),
      },
      { k: "Confirm", t: "Choose <b>Make admin</b> in the dialog. Admins can invite people and remove members. If you make an admin a member again, they can no longer do either. Links they made keep working until they expire, and on relay 0.3.0 only a ban cancels them.", frame: settings("", confirm("admin")) },
    ],
  },
  {
    id: "remove",
    label: "Remove someone",
    steps: [
      OPEN,
      MEMBERS("dots", "Under <b>Community admin</b>, choose <b>Membership</b>. Then choose the <b>…</b> button on the person's row."),
      { k: "Choose Remove", t: "Choose <b>Remove</b>. The owner can remove anyone except themselves. Admins can remove members.", frame: settings("remove") },
      { k: "Confirm", t: "Choose <b>Remove</b> in the dialog. Buzz disconnects the person and their agents. They can still get back in with any invite link that hasn't expired.", frame: settings("", confirm("remove")) },
    ],
  },
];

/** A click-through: its flows when there's more than one, the drawing, then the step's words and its controls. */
export function clickThroughHTML(flows: Flow[], flow: number, step: number): string {
  const f = flows[Math.max(0, Math.min(flows.length - 1, flow))];
  const n = Math.max(0, Math.min(f.steps.length - 1, step));
  const s = f.steps[n];
  // the computer or the phone first, keeping the same kind of flow on the other side
  const views = [...new Set(flows.map((x) => x.view).filter((v) => !!v))] as (keyof typeof VIEWS)[];
  const side = f.view ? flows.filter((x) => x.view === f.view) : flows;
  const pick = (v: keyof typeof VIEWS) => {
    const same = flows.findIndex((x) => x.view === v && x.label === f.label);
    return same >= 0 ? same : flows.findIndex((x) => x.view === v);
  };
  return `<div class="mb">
    ${views.length > 1 ? `<div class="mb-views" role="tablist" aria-label="Which device">${views.map((v) => `<button type="button" role="tab" data-mb-flow="${pick(v)}" aria-selected="${v === f.view}">${ti(VIEWS[v][0])}${VIEWS[v][1]}</button>`).join("")}</div>` : ""}
    ${side.length > 1 ? `<div class="mb-flows" role="tablist" aria-label="What to do">${side.map((x) => `<button type="button" role="tab" data-mb-flow="${flows.indexOf(x)}" aria-selected="${x === f}">${x.label}</button>`).join("")}</div>` : ""}
    <div class="mb-stage"><div class="mb-canvas${s.loop ? " loop" : ""}">${s.frame}</div></div>
    <div class="mb-text">
      <p class="mb-n"><span>0${n + 1}</span> / 0${f.steps.length}</p>
      <h4 class="mb-h">${s.k}</h4>
      <p class="mb-p">${s.t}</p>
      <div class="mb-nav">
        <button type="button" class="mb-go" data-mb="${n - 1}" aria-label="Previous step"${n === 0 ? " disabled" : ""}>←</button>
        <span class="mb-dots-nav">${f.steps.map((x, j) => `<button type="button" data-mb="${j}" aria-label="Step ${j + 1}: ${x.k}" aria-current="${j === n}"></button>`).join("")}</span>
        <button type="button" class="mb-go next" data-mb="${n + 1}" aria-label="Next step"${n === f.steps.length - 1 ? " disabled" : ""}>→</button>
      </div>
    </div>
  </div>`;
}

/** The canvas is drawn at 560 x 340 and scaled to the stage, like an SVG viewBox. */
export function fitMembers(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(".mb-stage").forEach((stage) => {
    const fit = () => stage.style.setProperty("--s", String(Math.min(1, stage.clientWidth / 560)));
    fit();
    new ResizeObserver(fit).observe(stage);
  });
}
