import { getValues, isPrivate, onValues, setValues, trackHash, trackOf, type Cloud } from "../lib/values";

/**
 * Which cloud runs the confidential VM, under the guide's heading (the owner's pick of 2026-12-10, "1C"):
 * the card shows both clouds' range, and this switch picks one. Its facts and "What you give up" follow
 * confidential-vm-aws.md and confidential-vm.md (AWS test of 2026-12-09; Phala tests of 2026-12-09;
 * Phala's November 2026 incident report; TEE.fail, October 2025).
 */
const CLOUDS: { k: Cloud; name: string }[] = [
  { k: "aws", name: "AWS" },
  { k: "phala", name: "Phala Cloud" },
];

const FACTS: Record<Cloud, { key: string; cost: (priv: boolean) => string; trade: string }> = {
  aws: { key: "On a disk only you unlock", cost: (p) => `About $76${p ? "" : ", plus a domain"}`, trade: "You unlock it after every restart" },
  phala: { key: "Sealed in the VM", cost: (p) => `About $87${p ? "" : ", plus a domain"}`, trade: "No SSH or backups yet" },
};

const PHALA_REPORT = "https://phala.com/posts/phala-november-detailed-incident-report";
const row = (h: string, t: string) => `<span class="pa-tip-row"><i>${h}</i>${t}</span>`;
const GIVES: Record<Cloud, string> = {
  aws: [
    row("Unlock", "The disk key stays on your computer. After every restart, the community stays down until you unlock it."),
    row("The proof's limit", "It covers the firmware AWS starts your server with, not its disk. AWS could change the disk to catch your key at the next unlock."),
    row("Trust", "You trust AMD's chip and AWS. It isn't built to stop someone with physical access."),
  ].join(""),
  phala: [
    row("No way in", "No SSH, and logs stay off, because turning them on publishes them."),
    row("No backups", "Nothing copies the data out. Deleting the server deletes the community, and an upgrade can't be undone."),
    row("Trust", "You trust Intel's chip and Phala's key service. It isn't built to stop someone with physical access."),
    row(
      "2026 breaches",
      `Attackers got into Phala's systems twice in 2026. In November they stole an old master key of its key service, and Phala replaced it. <a href="${PHALA_REPORT}" target="_blank" rel="noopener">Phala's report</a>`,
    ),
  ].join(""),
};
const TAILSCALE = row("Tailscale", "Every member runs it, phones included. The Tailscale name is the community's address for good.");

export function mountCloud(host: HTMLElement): void {
  host.classList.add("cloud");
  host.innerHTML = `
    <div class="cl-row">
      <span class="cl-q" id="cl-q">Which cloud?</span>
      <div class="setup-choice cl-choice" role="group" aria-labelledby="cl-q">
        ${CLOUDS.map((c) => `<button type="button" data-cloud="${c.k}" aria-pressed="false">${c.name}</button>`).join("")}
      </div>
    </div>
    <dl class="cl-dl" data-cl-dl></dl>`;

  const sync = () => {
    const { cloud } = getValues();
    const priv = isPrivate(trackOf());
    host.querySelectorAll<HTMLButtonElement>("[data-cloud]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cloud === cloud)));
    const f = FACTS[cloud];
    const give = `<span class="pa-qw pa-qw-key pa-qw-give">
        <button type="button" class="pa-q" aria-label="What does a confidential VM on ${cloud === "aws" ? "AWS" : "Phala Cloud"} give up?" aria-expanded="false" aria-controls="cl-give">?</button>
        <span class="pa-tip" id="cl-give">
          <b>What you give up</b>
          ${priv ? TAILSCALE : ""}${GIVES[cloud]}
          <a class="pa-tip-go" href="#operations" data-q-link="read">Who can read your messages? ↓</a>
        </span>
      </span>`;
    host.querySelector<HTMLElement>("[data-cl-dl]")!.innerHTML = [
      ["Relay key", f.key, ""],
      ["Cost a month", f.cost(priv), ""],
      ["Tradeoff", f.trade, give],
    ]
      .map(([dt, dd, icon]) => `<div><dt>${dt}${icon}</dt><dd>${dd}</dd></div>`)
      .join("");
  };

  const close = () =>
    host.querySelectorAll(".pa-qw.open").forEach((w) => {
      w.classList.remove("open");
      w.querySelector(".pa-q")!.setAttribute("aria-expanded", "false");
    });

  host.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    // the question mark opens its note on a tap, as on the cards
    const q = t.closest<HTMLButtonElement>(".pa-q");
    if (q) {
      const open = q.closest(".pa-qw")!.classList.toggle("open");
      q.setAttribute("aria-expanded", String(open));
      return;
    }
    if (t.closest(".pa-tip")) return;
    close();
    const b = t.closest<HTMLButtonElement>("[data-cloud]");
    if (!b) return;
    setValues({ cloud: b.dataset.cloud as Cloud });
    try {
      history.replaceState(null, "", `#${trackHash(trackOf())}`);
    } catch {
      /* ignore */
    }
  });
  document.addEventListener("click", (e) => {
    if (!host.contains(e.target as Node)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  sync();
  onValues(sync);
}
