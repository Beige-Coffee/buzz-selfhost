/**
 * The skill's Markdown, parsed into the guide's step-by-step view. The skill folder is the only
 * source: every command and check the page shows is what agents read and run, so the two can't
 * drift. Runs at build time (vite.config.ts) and fails the build when the files stop matching the
 * shape below, instead of quietly dropping steps.
 *
 * The shape, as the reference files write it:
 * - A step starts with `N. **Title.**` (a list item) or `**N. Title.**` (a paragraph). N may carry
 *   a P, as in `2P.` or `P2.`, for the private-network variant.
 * - Backticked modes in the title's parentheses, like (`server`) or (`private` and `local`), limit
 *   a step to those modes. Without them, a step applies to every mode its file covers.
 * - A bold paragraph that isn't a step ends the one before it. It becomes an optional step when
 *   its title carries modes, like **Optional hardening (`server`; …).**, and is skipped otherwise.
 */
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { Marked } from "marked";
import { SUMMARIES } from "../src/data/summaries.ts";

export type Track = "vps" | "vps-private" | "cvm" | "cvm-private" | "cvm-aws" | "cvm-aws-private" | "own-public" | "own-private" | "practice" | "k8s" | "k8s-private";
export interface SkillStep {
  id: string;
  title: string;
  tracks: Track[];
  optional?: boolean;
  /** the step as HTML, with the skill's shell variables turned into the page's {{KEYS}} */
  html: string;
}
export interface SkillFix {
  tracks: Track[];
  symptom: string;
  fix: string;
}
/** An item from operations.md, as one of the page's operations cards shows it. */
export type OpKind = "people" | "audit" | "backup" | "restore" | "upgrade";
export interface SkillOp {
  tracks: Track[];
  kind: OpKind;
  title: string;
  html: string;
}
/** A numbered step from agents.md: its bold title, then the rest as HTML, commands included. */
export interface AgentStep {
  title: string;
  html: string;
}
/**
 * agents.md, as the Agents answers in Running your relay show it (src/scenes/agents.ts). The page
 * draws its own pictures and says its own recommendations; the steps, commands, tables and the
 * example instruction come from here, so the page and the skill can't say different things.
 */
export interface SkillAgents {
  /** the example instruction, one sentence a line; the page names what each line is for */
  instruction: string[];
  /** Harness, You need, Runs on */
  harness: [string, string, string, string][];
  /** keeping an agent answering: a computer that stays on, with Buzz open */
  stayOn: AgentStep[];
  /** how an agent on your own server works: the list that opens that section */
  needs: AgentStep[];
  /** an agent on your own server: your part */
  server: AgentStep[];
  /** the prompt that sets it up, for your coding agent, with the skill's $ORIGIN as {{HTTP_ORIGIN}} */
  prompt: string;
  /** symptom, cause and fix */
  symptoms: [string, string][];
  /** getting agents to work together: each BUZZ_ACP_RESPOND_TO setting, who its mentions and direct messages reach */
  modes: [string, string, string][];
}
export interface SkillData {
  steps: SkillStep[];
  fixes: SkillFix[];
  ops: SkillOp[];
  mobile: { title: string; html: string }[];
  agents: SkillAgents;
  /** where the step-by-step view has a reader download the skill, so its scripts run by that path */
  home: string;
  preparation: string;
  /**
   * the image the skill recommends, from SKILL.md's metadata (`tested-image`, `tested-digest` and
   * `tested-commit`, the block/buzz commit it was built from), and the Helm chart kubernetes.md installs
   */
  pin: { tag: string; digest: string; commit: string; chart: string };
}

// a confidential VM on AWS is compose.md on a server, after confidential-vm-aws.md's steps A1 to A5
const SERVER: Track[] = ["vps", "own-public", "cvm-aws"];
const PRIVATE: Track[] = ["vps-private", "own-private", "cvm-aws-private"];
const LOCAL: Track[] = ["practice"];
const COMPOSE: Track[] = [...SERVER, ...PRIVATE, ...LOCAL];
const K8S: Track[] = ["k8s", "k8s-private"];
const CVM: Track[] = ["cvm", "cvm-private"];
export const TRACKS: Track[] = [...COMPOSE, ...K8S, ...CVM];

const fail = (msg: string): never => {
  throw new Error(`skill parser: ${msg}`);
};

/** Which tracks a step belongs to, per file: from its modes, or from whether it's a P step. */
const FILES: Record<string, (modes: string[], p: boolean, where: string) => Track[]> = {
  // first, so its steps A1 to A5 come before compose.md's; LATER moves A6 and the shutdown note
  "confidential-vm-aws.md": (modes, _p, where) =>
    modes.length
      ? modes.flatMap((m) => ({ public: ["cvm-aws"], private: ["cvm-aws-private"] } as Record<string, Track[]>)[m] ?? fail(`${where}: unknown mode \`${m}\``))
      : ["cvm-aws", "cvm-aws-private"],
  "compose.md": (modes, p, where) =>
    modes.length
      ? modes.flatMap((m) => ({ server: SERVER, private: PRIVATE, local: LOCAL })[m] ?? fail(`${where}: unknown mode \`${m}\``))
      : p
        ? PRIVATE
        : COMPOSE,
  // the private section replaces the public steps, so a P step is private and a plain one public
  "kubernetes.md": (_modes, p) => (p ? ["k8s-private"] : ["k8s"]),
  // as in compose.md: a step without modes is on both setups, and a P step only on the private one
  "confidential-vm.md": (modes, p, where) =>
    modes.length
      ? modes.flatMap((m) => ({ public: ["cvm"], private: ["cvm-private"] } as Record<string, Track[]>)[m] ?? fail(`${where}: unknown mode \`${m}\``))
      : p
        ? ["cvm-private"]
        : CVM,
};

/**
 * Steps the page shows on fewer setups than their file's rule gives them. On the page, compose.md step 9
 * is only its phone pairing edit (MINIO_EDIT takes the other one out), and phones can't pair with a
 * local test, so the step shows on the server and private setups.
 */
const SHOWN_ON: Record<string, Track[]> = { "compose-9": [...SERVER, ...PRIVATE] };

/**
 * Steps that belong after another one, though their file comes earlier: confidential-vm-aws.md's unlock after
 * every restart ends the AWS guide, after Join, and its shutdown note follows compose.md's.
 */
const LATER: Record<string, string> = {
  "confidential-vm-aws-A6": "skill-4",
  "confidential-vm-aws-shutting-it-down-on-aws": "compose-shutting-a-server-down",
};

/**
 * The skill's folder on a reader's computer: its first step on the page downloads it here, and the
 * skill's `$SKILL` becomes this path, so its scripts run from any shell.
 */
const HOME = "~/buzz-skill";

/** The skill's shell variables, as the page's panel fills them in. */
const VARS: [RegExp, string][] = [
  [/\$SKILL\b/g, `${HOME}/self-host-buzz`],
  [/\$DIGEST\b/g, "{{DIGEST}}"],
  [/\$COMMIT\b/g, "{{COMMIT}}"],
  [/\$TAG\b/g, "{{TAG}}"],
  [/\$DOMAIN\b/g, "{{DOMAIN}}"],
  [/\$HOST\b/g, "{{HOST}}"],
  [/\$RELAY_URL\b/g, "{{RELAY_URL}}"],
  [/\$ORIGIN\b/g, "{{HTTP_ORIGIN}}"],
  [/\$OWNER_HEX\b/g, "{{OWNER_HEX}}"],
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const md = new Marked({
  gfm: true,
  renderer: {
    // the page's own command style, which gets a copy button
    code({ text, escaped }) {
      return `<pre class="cmd">${escaped ? text : esc(text)}</pre>\n`;
    },
  },
});

/** Keep coverage limits visible; translate internal metadata wording for readers. */
function presentation(markdown: string): string {
  return markdown.replace(/the `tested-image` tag in SKILL\.md's header/g, "the image the skill recommends");
}

/**
 * The site launches with Buzz 1.0 and calls it "Buzz". The skill's notes for Buzz 0.X, older phone
 * apps and bundles from before Silo (2026-10-07) stay in the skill, for agents on older setups, and
 * come out of the text here. A phrase's spaces match any line break, as the skill's Markdown wraps.
 */
const phrase = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+"), "g");
// compose.md step 9's edit for bundles from before Silo: a whole list item, its commands included
const MINIO_EDIT = /^ *- \*\*MinIO images\.\*\*[\s\S]*?(?=^ *- \*\*)/m;
const CURRENT: [RegExp, string][] = [
  // compose.md
  [phrase("Up to two edits to tracked files"), "Edits to tracked files"],
  [phrase(" The CORS line also admits Buzz 0.X, which calls the relay's HTTP API from `tauri://localhost` (`http://tauri.localhost` on Windows); without them, joining from Buzz 0.X fails with `Load failed` (block/buzz#2872). Buzz 1.0 makes those calls from the app itself, so CORS doesn't affect it."), ""],
  [phrase("(the file store, Silo or MinIO)"), "(the file store, Silo)"],
  // kubernetes.md
  [phrase(", let Buzz 0.X in (block/buzz#2872; Buzz 1.0 doesn't need it)"), ""],
  // SKILL.md, Check it and Join
  [phrase("lets Buzz 0.X in (CORS), "), ""],
  [phrase(" In Buzz 0.X, paste the same address into its Join a community screen."), ""],
  [phrase("(Settings, Identity in Buzz 1.0)"), "(Settings, Identity)"],
  [phrase(" In Buzz 0.X, the same things are in Settings, Invites."), ""],
  [phrase("`Relay request failed (403)` in Buzz 1.0, or `Not a member yet` in Buzz 0.X, means"), "`Relay request failed (403)` means"],
  [phrase(" (Buzz 0.X: Settings, Mobile)"), ""],
  [phrase(" (older phones show a code to compare instead)"), ""],
  // operations.md
  [phrase("from the Buzz app: in Buzz 1.0, Settings, Identity,"), "from the Buzz app: Settings, Identity,"],
  [phrase('; in Buzz 0.X, the Join screen.'), '.'],
  [phrase(" (Buzz 0.X: Settings, Invites)"), ""],
  [phrase(" or one of Buzz 0.X's"), ""],
  [phrase(" The file store's volume keeps MinIO's name with Silo too, so the commands are the same for every tag."), ""],
  [phrase(" (half a minute when the upgrade swaps MinIO for Silo)"), ""],
  [/\s+From a tag before 2026-10-07 to a later one,[\s\S]*?describes\.\s+Either way, list/g, " List"],
  [phrase(" on a bundle from 2026-10-07 on"), ""],
  // agents.md: the page's Agents answers are tips, so they leave out the skill's notes on what was tested
  [phrase("`cargo build --release -p buzz-cli` (not tested)."), "`cargo build --release -p buzz-cli`."],
  [phrase("removes the mark, as the test showed:"), "removes the mark:"],
  // troubleshooting.md
  [phrase("(Buzz 1.0: Settings, Identity)"), "(Settings, Identity)"],
  [phrase("; Buzz 0.X needs it byte for byte"), ""],
  [phrase(", or Buzz 0.X: `Not a member yet`"), ""],
  [phrase(" A local test at `ws://127.0.0.1:3000`, from before compose.md's local mode moved to `wss://localhost`, only takes Buzz 0.X."), ""],
  [phrase(", or Buzz 0.X `WebSocket connection failed: HTTP error: 404 Not Found`"), ""],
  // the site never talks about testing (docs/decisions.md): the skill keeps its test notes, the page drops them
  [/\s+\((?:not tested|untested)\)/g, ""],
  // operations.md and kubernetes.md: each "In testing" note, said as what happens (the build fails on a new one)
  [phrase(" In testing, an agent posted in a chat that named it. Its key without the attestation was refused, and so was an agent of a non-member."), " The relay refuses an agent's key that has no attestation, and an agent whose owner isn't a member."],
  [phrase(" In testing, the delete finished once the setting was back on."), " The delete finishes once the setting is back on."],
  [/\s+In testing, messages, files,[\s\S]*?worked with the good dump\./g, ""],
  [phrase("In testing, deleting a DigitalOcean cluster didn't always delete its volumes"), "Deleting a DigitalOcean cluster doesn't always delete its volumes"],
  // confidential-vm.md step 7 and operations.md's Confidential VM upgrade
  [phrase(" In testing, the certificate came about 40 seconds after the restart."), " The certificate comes about 40 seconds after the restart."],
  [phrase(", about 90 seconds in testing, and phones kept their notifications."), ", about 90 seconds, and phones keep their notifications."],
  // "Buzz 1.0" is the only Buzz the page covers, so it says "Buzz". A full version, such as 1.0.0, stays.
  [/Buzz 1\.0(?![.\d])/g, "Buzz"],
];
// troubleshooting.md rows that are only about Buzz 0.X, a preview build from before 1.0.0, or a bundle from before Silo
const OLD_ROWS = /^\| (Pull fails for `quay\.io\/minio|Buzz 0\.X can't join|An older Buzz preview:|After an upgrade to a Silo bundle|Docker warns `The requested image's platform)/;
// what the site must never show; a new note in the skill like these needs a rule above
const OLD = /Buzz 0\.X|Buzz 1\.0(?![.\d])|older phones|before 2026-10-07|2026-10-07 on|MinIO for Silo|Silo or MinIO|quay\.io\/minio|\(not tested\)|\bIn testing\b/;

function current(markdown: string): string {
  return markdown
    .replace(MINIO_EDIT, "")
    .split(/(```[\s\S]*?```)/)
    .map((part, i) => (i % 2 ? part : CURRENT.reduce((t, [re, to]) => t.replace(re, to), part)))
    .join("");
}

/**
 * A link between the skill's files, as the page has them: operations.md is the Running your relay
 * section, troubleshooting.md the step view's "If a step fails" list, compose.md and kubernetes.md the
 * step view itself, and any other file the copy the site serves. `from` is the folder of the file the
 * link is in. Any other Markdown file has no place on the page, so it fails the build.
 */
const PAGE: Record<string, string> = {
  "references/operations.md": "#operations",
  "references/security.md": "#security",
  "references/manual.md": "#commands",
  "references/mobile.md": "#to=fq-tab-notifications&q=notifications",
  "references/troubleshooting.md": "#fixes",
  "references/compose.md": "#commands",
  "references/kubernetes.md": "#commands",
  "references/confidential-vm.md": "#commands",
  // agents.md is the Agents answers in Running your relay: the first leads to the others
  "references/agents.md": "#to=fq-tab-agents&q=agents",
  "references/agents.md#run-an-agent-on-your-own-server": "#to=fq-tab-agent-remote&q=agent-remote",
};
function pageLink(href: string, from: string): string {
  if (/^([a-z]+:|#)/.test(href)) return href;
  const path = posix.normalize(posix.join(from, href.replace(/#.*$/, "")));
  // a link to a section that has a place of its own on the page goes there
  const fragment = href.match(/#.+$/)?.[0];
  if (fragment && `${path}${fragment}` in PAGE) return PAGE[`${path}${fragment}`];
  if (path in PAGE) return PAGE[path];
  if (path.endsWith(".md") || path.startsWith("..")) fail(`a link to ${href} from ${from || "SKILL.md"}: add it to PAGE in build/skill.ts`);
  return `skills/self-host-buzz/${path}`;
}
const links = (html: string, from: string) => html.replace(/<a href="([^"]+)"/g, (_, href: string) => `<a href="${pageLink(href, from)}"`);

const vars = (text: string) => VARS.reduce((t, [re, key]) => t.replace(re, key), text);

function toHTML(markdown: string, from: string): string {
  let text = vars(current(presentation(markdown)));
  // issue references outside code become links
  text = text.replace(/(^|[\s(])block\/buzz#(\d+)/g, "$1[block/buzz#$2](https://github.com/block/buzz/issues/$2)");
  return links(md.parse(text) as string, from)
    // a check is "Check:" or "Check, on the server:"; "Check the npub first" is an instruction
    .replace(/<p>Check(?=[:,])/g, '<p class="chk">Check')
    .replace(/<a href="http/g, '<a rel="noopener" href="http')
    .trim();
}

/** "DNS and ports (`server`)." → title "DNS and ports", modes ["server"]. */
function readTitle(raw: string): { title: string; modes: string[] } {
  const modes: string[] = [];
  const title = raw
    .replace(/\s*\(([^)]*)\)/g, (group, inner: string) => {
      const found = [...inner.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      modes.push(...found);
      return found.length ? "" : group;
    })
    .replace(/[.:]\s*$/, "")
    .trim();
  return { title, modes };
}

interface Block {
  kind: "step" | "note";
  num: string;
  titleRaw: string;
  rest: string;
  body: string[];
}

const LIST_STEP = /^(A?\d+P?)\. \*\*(.+?)\*\*(.*)$/;
const PARA_STEP = /^\*\*(P?\d+)\. (.+?)\*\*(.*)$/;
const NOTE = /^\*\*([^*]+?)\*\*(.*)$/;

function blocks(markdown: string): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    else if (!fenced) {
      const step = line.match(LIST_STEP) ?? line.match(PARA_STEP);
      const note = step ? null : line.match(NOTE);
      if (step || note || /^#/.test(line)) {
        if (cur) out.push(cur);
        cur = step
          ? { kind: "step", num: step[1], titleRaw: step[2], rest: step[3], body: [] }
          : note
            ? { kind: "note", num: "", titleRaw: note[1], rest: note[2], body: [] }
            : null;
        continue;
      }
    }
    cur?.body.push(line);
  }
  if (cur) out.push(cur);
  return out;
}

/** What follows a bold title, then the lines under it without their list indent. */
function joinRest(restRaw: string, lines: string[], capitalize = false): string {
  let rest = restRaw.trim();
  if (/^[,;]/.test(rest) || capitalize) rest = rest.replace(/^[,;]\s*/, "").replace(/^\w/, (c) => c.toUpperCase());
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length), 99);
  const body = lines.map((l) => l.slice(Math.min(indent, l.match(/^ */)![0].length))).join("\n");
  return `${rest}\n${body}`.trim();
}
const blockMarkdown = (b: Block) => joinRest(b.rest, b.body);

function fileSteps(dir: string, file: string): SkillStep[] {
  const rule = FILES[file];
  const name = file.replace(/\.md$/, "");
  return blocks(readFileSync(join(dir, "references", file), "utf8")).flatMap((b): SkillStep[] => {
    const { title, modes } = readTitle(b.titleRaw);
    const where = `${file} ${b.num || title}`;
    if (b.kind === "note") {
      if (!modes.length) return [];
      return [{ id: `${name}-${title.toLowerCase().replace(/\W+/g, "-")}`, title, tracks: rule(modes, false, where), optional: true, html: toHTML(blockMarkdown(b), "references") }];
    }
    const html = toHTML(blockMarkdown(b), "references");
    if (!title || !html) fail(`${where}: empty title or body`);
    const id = `${name}-${b.num}`;
    return [{ id, title, tracks: SHOWN_ON[id] ?? rule(modes, b.num.includes("P"), where), html }];
  });
}

/** SKILL.md's "## 3. Check it" and "## 4. Join": the end of every setup. */
function skillSections(dir: string): SkillStep[] {
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  return [...text.matchAll(/^## (\d+)\. (.+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)]
    .filter((m) => m[1] === "3" || m[1] === "4")
    .map((m) => ({ id: `skill-${m[1]}`, title: m[2].replace(/, for every setup$/, "").trim(), tracks: [...TRACKS], html: toHTML(m[3], "") }));
}

/** troubleshooting.md's table. A row's prefix, like `Kubernetes:`, limits it to that setup. */
function fixes(dir: string): SkillFix[] {
  const rows = readFileSync(join(dir, "references", "troubleshooting.md"), "utf8")
    .split("\n")
    .filter((l) => l.startsWith("| ") && !/^\| (Symptom|---)/.test(l) && !OLD_ROWS.test(l));
  return rows.map((row) => {
    const cells = row.slice(2, -2).split(" | ");
    if (cells.length !== 2) fail(`troubleshooting.md: a row without two cells: ${row.slice(0, 60)}`);
    const [symptom, fix] = cells;
    const tracks: Track[] = /^Kubernetes or Compose:/.test(symptom)
      ? [...TRACKS]
      : /^Kubernetes:/.test(symptom)
        ? K8S
        : /^Private:/.test(symptom)
          ? PRIVATE
          : /^Local:/.test(symptom)
            ? LOCAL
            : /^Own hardware, public:/.test(symptom)
              ? (["own-public"] as Track[])
              : [...TRACKS];
    const inline = (cell: string) => links(md.parseInline(vars(current(presentation(cell)))) as string, "references");
    return { tracks, symptom: inline(symptom), fix: inline(fix) };
  });
}

/** operations.md: a section per setup, a bold-titled bullet per task. */
const OP_SECTIONS: Record<string, Track[]> = { "Docker Compose": COMPOSE, Kubernetes: K8S, "Confidential VM": CVM };
const OP_KINDS: Record<string, OpKind> = { "add a member": "people", "local agents": "people", "read the audit log": "audit", "back up": "backup", restore: "restore", upgrade: "upgrade" };

/** Sentences of operations.md that "Can you require approval before an agent joins?" (agents.ts) rests on. */
const OPERATIONS_SAYS = [
  "To approve each agent yourself",
  "Agents you don't add are locked out",
  "set `BUZZ_ALLOW_NIP_OA_AUTH=false` in `.env`",
  "restricted: not a relay member",
  "Buzz then shows \"Couldn't finish\" under the agent's name",
  "The community refused the agent event: You must be a relay member to access this relay",
  "the same setting is the chart's `relay.allowNipOaAuth` value",
  "It records no owner for an agent that never got in through its owner",
];

function ops(dir: string): SkillOp[] {
  const text = readFileSync(join(dir, "references", "operations.md"), "utf8");
  const flat = text.replace(/\s+/g, " ");
  for (const claim of OPERATIONS_SAYS) if (!flat.includes(claim)) fail(`operations.md no longer says "${claim}", which "Can you require approval before an agent joins?" rests on: change src/scenes/agents.ts to match, then OPERATIONS_SAYS in build/skill.ts`);
  const out: SkillOp[] = [];
  for (const sec of text.matchAll(/^## (.+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)) {
    const name = sec[1].trim();
    const tracks = OP_SECTIONS[name] ?? fail(`operations.md: unknown section "${name}"`);
    for (const item of sec[2].split(/\n(?=- )/).filter((b) => b.startsWith("- "))) {
      const head = item.match(/^- \*\*(.+?)\*\*(.*)/) ?? fail(`operations.md ${name}: a bullet without a bold title: ${item.slice(0, 50)}`);
      const title = head[1].replace(/[.:]\s*$/, "").trim();
      const kind = OP_KINDS[title.toLowerCase()] ?? fail(`operations.md ${name}: unknown task "${title}"`);
      let markdown = joinRest(head[2], item.split("\n").slice(1), true);
      // the skill's own rule: drop the flag in private mode, which the page's {{RUN}} does per setup
      if (name === "Docker Compose") markdown = markdown.replace(/BUZZ_COMPOSE_TLS=true \.\/run\.sh/g, "{{RUN}}");
      out.push({ tracks, kind, title, html: toHTML(markdown, "references") });
    }
    for (const kind of ["people", "backup", "upgrade"] as OpKind[])
      if (!out.some((o) => o.kind === kind && o.tracks === tracks)) fail(`operations.md ${name}: no ${kind} task`);
  }
  return out;
}

/**
 * The reference sections the page places by name: mobile.md's, which the phones answer shows or
 * folds by title (src/scenes/faq.ts). A rename or a move there is an edit here and in the scene.
 */
const SECTIONS: Record<string, string[]> = {
  "mobile.md": ["Use Block's gateway", "Turn notifications on", "Pair a phone", "Test with the phone locked", "What Block and Apple see", "Android", "Run your own gateway"],
};

/** Reader-facing reference sections share their source with the installed skill. */
function referenceSections(dir: string, file: string): { title: string; html: string }[] {
  const text = readFileSync(join(dir, "references", file), "utf8");
  const sections = [...text.matchAll(/^## (.+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)]
    .map((s) => ({ title: s[1].trim(), html: toHTML(s[2], "references") }));
  const titles = sections.map((s) => s.title).join(" | ");
  if (titles !== SECTIONS[file].join(" | ")) fail(`${file}: the page expects the sections "${SECTIONS[file].join(" | ")}", and found "${titles}"`);
  return sections;
}

/**
 * The Security section states two practices in its own words and links to security.md for the rest
 * (src/scenes/security.ts). Each of its claims rests on one of these sentences, so if the skill stops
 * saying one, the build stops until the page is changed to match.
 */
const SECURITY_SAYS = [
  "with no sandbox and no approval prompts",
  "So an agent can do what its person's account can do on that computer",
  "Any of them can carry instructions that try to redirect it",
  "give agents a machine of their own",
  // How do you keep your data and community safe with agents? (agents.ts): no limit to some files
  "A Workspace is only the folder the agent starts in",
  "A private community needs the same care with less urgency",
  // its risks (agents.ts, RISKS)
  "Watches an agent sets up",
  "one can reach beyond the permissions its",
  "Use a model provider your team has approved for what the agent can read",
  "It is not a file or network sandbox",
  "share there only what you would publish",
  "A member's own agents get in through that member's membership, without anyone adding them",
  "Any member can read an open channel, its whole history included, and can see who else is a member",
  "who has its link",
  // the Agents answers' "One agent per audience" (src/scenes/agents.ts) rests on these two
  "Give each audience its own agent",
  "can repeat it in an open channel or a direct message, asked plainly or tricked",
  // "Can we require two-factor sign-in?" and "Can someone use a different identity in each community?" (faq.ts)
  "Buzz has no second factor of its own",
  "put the relay on a private network whose login asks for a second factor",
  "Buzz on desktop holds one key at a time, for every community",
];
function securityClaims(dir: string): void {
  const text = readFileSync(join(dir, "references", "security.md"), "utf8").replace(/\s+/g, " ");
  for (const claim of SECURITY_SAYS) if (!text.includes(claim)) fail(`security.md no longer says "${claim}", which the Security section rests on: change src/scenes/security.ts to match, then SECURITY_SAYS in build/skill.ts`);
}

/**
 * agents.md's sections, by title, as the Agents answers place them (src/scenes/agents.ts). The
 * answers' own words rest on the sentences in AGENTS_SAYS, so if the skill stops saying one, the
 * build stops until the page is changed to match.
 */
const AGENT_SECTIONS = [
  "Tell an agent its job",
  "Pick a harness and model",
  "Keep an agent answering",
  "Run an agent on your own server",
  "When it shows as a person, or never answers",
  "Get agents to work together",
];
const AGENTS_SAYS = [
  "They don't give it tools, logins or permissions",
  "Neither the README nor Block's help and support pages recommend one over another",
  "A local agent answers only while Buzz is open on its computer and that computer is awake",
  // How do you keep an agent always online?: the steps for each place (agentflow.ts, onStayFlows and onLaptopFlows)
  "Claude and Codex agents need macOS or Linux",
  "If you use a Builderlab account, choose Sign in with Builderlab instead",
  "An agent answers only its owner",
  "Buzz keeps an agent's key on the computer where you created it",
  "set Keep this Mac awake to Always",
  "Closing a laptop's lid still puts it to sleep",
  "Buzz has this setting on Macs only",
  "On Linux or Windows, turn off sleep in the system's own settings",
  "Buzz 1.0 has no built-in way to do this",
  "A bot added as a member with no proof on its profile shows as a person",
  "It has no expiry",
  "has no way to revoke one",
  "It isn't tied to one community either",
  "The owner's own Buzz agents take requests from it",
  "Removing the owner from the community cut off all of the owner's agents in testing",
  "It answers only its owner unless started with `--respond-to anyone` or an allowlist",
  "Buzz shows it as an agent, with no owner, and nothing it does acts for you",
  "It keeps messages to the channel brief",
  "This is the agent mark",
  "Buzz never sets it on its own agents",
  "Buzz on phones doesn't read the flag",
  // "How do we run an agent on our own server?": the answer's own words
  "the agent can put them together itself",
  "Block removed it from its repository on",
  "the relay then doesn't record who owns the agent",
  "it gets a person's rate limit",
  "To cut an agent off, delete its",
  "The agent's own tools can read that key",
  "`buzz channels set-add-policy --policy anyone` publishes that profile",
  // "How do you get agents to work together?": the answer's own words
  "When anyone else mentions it, a person or their agent, nothing happens",
  "Buzz 1.0 has no setting to change this for an agent made in Buzz",
  "The relay doesn't make it, so anyone can still mention any agent",
  "An agent works with the access of the computer it runs on",
  "Your agent can read the whole thread, the other agent's messages included",
  "Buzz gives the agent that message as information, not as a request",
  "You can pause or delete a watch on the agent's Attention tab",
  "Listing a person doesn't include their agents",
  "An npub in it keeps `buzz-acp` from starting",
  "and with `allowlist`, `BUZZ_ACP_RESPOND_TO_ALLOWLIST` lists who else",
  "Buzz copies public keys as npubs",
  "Give an agent that answers anyone no ownership proof, so it can't direct your other agents",
];
/** A Markdown table's rows, header and rule left out, as inline HTML cells. */
function tableRows(markdown: string, cells: number, where: string): string[][] {
  // the header row, then the rule row (|---|), then the rows
  const rows = markdown.split("\n").filter((l) => l.startsWith("|")).slice(1).filter((l) => !/^\|[\s|:-]+\|$/.test(l));
  if (!rows.length) fail(`${where}: no table`);
  return rows.map((row) => {
    const out = row.slice(2, -2).split(" | ");
    if (out.length !== cells) fail(`${where}: a row without ${cells} cells: ${row.slice(0, 60)}`);
    return out.map((cell) => links(md.parseInline(vars(current(presentation(cell)))) as string, "references"));
  });
}
function agents(dir: string): SkillAgents {
  const text = readFileSync(join(dir, "references", "agents.md"), "utf8");
  const said = text.replace(/\s+/g, " ");
  for (const claim of AGENTS_SAYS) if (!said.includes(claim)) fail(`agents.md no longer says "${claim}", which the Agents answers rest on: change src/scenes/agents.ts to match, then AGENTS_SAYS in build/skill.ts`);
  const sections = new Map([...text.matchAll(/^## (.+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map((s) => [s[1].trim(), s[2]]));
  if ([...sections.keys()].join(" | ") !== AGENT_SECTIONS.join(" | ")) fail(`agents.md: the page expects the sections "${AGENT_SECTIONS.join(" | ")}", and found "${[...sections.keys()].join(" | ")}"`);
  const section = (title: string) => sections.get(title)!;
  const numbered = (title: string, count: number): AgentStep[] => {
    const out = blocks(section(title))
      .filter((b) => b.kind === "step")
      .map((b) => ({ title: md.parseInline(readTitle(b.titleRaw).title) as string, html: toHTML(blockMarkdown(b), "references") }));
    if (out.length !== count) fail(`agents.md "${title}": the page shows ${count} numbered steps, and found ${out.length}`);
    return out;
  };
  // the page names what each line of the example is for, so it needs exactly these five
  const example = section("Tell an agent its job").match(/```text\n([\s\S]*?)```/)?.[1].trim().split("\n") ?? fail('agents.md "Tell an agent its job": no ```text example');
  if (example.length !== 5) fail(`agents.md: the example instruction has ${example.length} lines, and the page labels five`);
  // what Buzz needs: the bullets that open the server section, before its first numbered step
  const opening = section("Run an agent on your own server").split(/^1\. \*\*/m)[0];
  const needs = opening
    .split(/\n(?=- \*\*)/)
    .filter((b) => b.startsWith("- **"))
    .map((b) => {
      const head = b.match(/^- \*\*(.+?)\*\*([\s\S]*)$/) ?? fail(`agents.md: a need without a bold title: ${b.slice(0, 50)}`);
      const rest = head[2].split(/\n\n/)[0].replace(/\n\s+/g, " ").trim();
      return { title: md.parseInline(head[1].replace(/\.$/, "")) as string, html: links(md.parseInline(vars(current(presentation(rest)))) as string, "references") };
    });
  if (needs.length !== 3) fail(`agents.md: the server section opens with ${needs.length} points, and the page shows three`);
  // the prompt for your coding agent: the section's only text block, its $ORIGIN filled in by the page
  const prompt = vars(section("Run an agent on your own server").match(/```text\n([\s\S]*?)```/)?.[1].trim() ?? fail('agents.md "Run an agent on your own server": no ```text prompt'));
  // the page shows the lines before the rules, and folds the rest
  if (!prompt.includes("\n\nNever print")) fail("agents.md: the prompt needs its rules to start a paragraph with \"Never print\": the page folds from there");
  if (/<(?!agent name>|instructions>)[^>]+>/.test(prompt)) fail("agents.md: the prompt has a <...> that isn't one of the page's blanks (agent name, instructions)");
  return {
    instruction: example,
    harness: tableRows(section("Pick a harness and model"), 4, "agents.md harness table") as [string, string, string, string][],
    stayOn: numbered("Keep an agent answering", 4),
    needs,
    server: numbered("Run an agent on your own server", 3),
    prompt,
    symptoms: tableRows(section("When it shows as a person, or never answers"), 2, "agents.md symptoms table") as [string, string][],
    modes: tableRows(section("Get agents to work together"), 3, "agents.md settings table") as [string, string, string][],
  };
}

export function parseSkill(dir: string): SkillData {
  securityClaims(dir);
  const all = [...Object.keys(FILES).flatMap((f) => fileSteps(dir, f)), ...skillSections(dir)];
  const steps = all.filter((s) => !LATER[s.id]);
  for (const [id, after] of Object.entries(LATER)) {
    const step = all.find((s) => s.id === id) ?? fail(`LATER in build/skill.ts names ${id}, which the skill no longer has`);
    const at = steps.findIndex((s) => s.id === after);
    if (at < 0) fail(`LATER in build/skill.ts puts ${id} after ${after}, which the skill no longer has`);
    steps.splice(at + 1, 0, step);
  }
  const ids = new Set<string>();
  for (const s of steps) {
    if (ids.has(s.id)) fail(`two steps with the id ${s.id}`);
    ids.add(s.id);
  }
  for (const id of Object.keys(SHOWN_ON)) if (!ids.has(id)) fail(`SHOWN_ON in build/skill.ts names ${id}, which the skill no longer has`);
  if (steps.filter((s) => s.id.startsWith("skill-")).length !== 2) fail("SKILL.md lost section 3 or 4");
  // Follow the steps yourself shows a one-line summary under each step's title
  for (const s of steps) if (!SUMMARIES[s.id]) fail(`step ${s.id} (${s.title}) has no one-line summary: add one to src/data/summaries.ts`);
  for (const t of TRACKS) {
    const n = steps.filter((s) => s.tracks.includes(t)).length;
    if (n < 5) fail(`only ${n} steps for ${t}`);
  }
  const meta = (key: string) => readFileSync(join(dir, "SKILL.md"), "utf8").match(new RegExp(`^  ${key}: *"?([^"\\s]+)"?$`, "m"))?.[1];
  const tag = meta("tested-image");
  const digest = meta("tested-digest");
  const commit = meta("tested-commit");
  if (!tag || !digest) fail("SKILL.md's metadata needs tested-image and tested-digest: every setup installs that image");
  // a release tag such as 0.3.0 doesn't name its commit, so the bundle's checkout comes from here
  if (!commit || !/^[0-9a-f]{40}$/.test(commit)) fail("SKILL.md's metadata needs tested-commit, the 40-character block/buzz commit tested-image was built from");
  if (/^sha-/.test(tag!) && !commit!.startsWith(tag!.slice(4))) fail(`tested-commit ${commit} is not the commit ${tag} names`);
  // every chart version kubernetes.md and operations.md name must be the same one
  const charts = new Set(
    ["kubernetes.md", "operations.md"].flatMap((f) => [...readFileSync(join(dir, "references", f), "utf8").matchAll(/charts\/buzz --version (\S+)/g)].map((m) => m[1])),
  );
  if (charts.size !== 1) fail(`the skill installs ${charts.size ? [...charts].join(" and ") : "no"} chart version: the page shows one`);
  const chart = [...charts][0];
  const data = { steps, fixes: fixes(dir), ops: ops(dir), mobile: referenceSections(dir, "mobile.md"), agents: agents(dir), home: HOME, preparation: toHTML(readFileSync(join(dir, "references", "manual.md"), "utf8").replace(/^# .*\n/, ""), "references"), pin: { tag: tag!, digest: digest!, commit: commit!, chart } };
  const agentText = [...data.agents.stayOn, ...data.agents.needs, ...data.agents.server].map((x) => x.html).concat(data.agents.instruction, data.agents.harness.flat(), data.agents.prompt, data.agents.symptoms.flat(), data.agents.modes.flat());
  for (const text of [...data.steps.map((x) => x.html), ...data.ops.map((x) => x.html), ...data.fixes.flatMap((x) => [x.symptom, x.fix]), ...agentText]) {
    const old = text.match(OLD);
    if (old) fail(`the site would show "${old[0]}": add a rule to CURRENT in build/skill.ts (${text.replace(/<[^>]+>/g, "").slice(0, 80)})`);
  }
  return data;
}

// `node build/skill.ts` prints each setup's steps, to see what the page will show
if (import.meta.url === `file://${process.argv[1]}`) {
  const data = parseSkill(join(import.meta.dirname, "../../skills/self-host-buzz"));
  for (const t of TRACKS) {
    const list = data.steps.filter((s) => s.tracks.includes(t));
    console.log(`${t} (${list.length}): ${list.map((s) => `${s.id}${s.optional ? "*" : ""}`).join(" ")}`);
  }
  console.log(`fixes: ${data.fixes.length}`);
  console.log(`pin: ${data.pin.tag}@${data.pin.digest}`);
  console.log(`commit: ${data.pin.commit}`);
  console.log(`chart: ${data.pin.chart}`);
  for (const t of TRACKS) console.log(`ops ${t}: ${data.ops.filter((o) => o.tracks.includes(t)).map((o) => `${o.kind}/${o.title}`).join(", ")}`);
  const a = data.agents;
  console.log(`agents: ${a.instruction.length} instruction lines, ${a.harness.length} harnesses, ${a.stayOn.length} stay-on steps, ${a.needs.length} needs, ${a.server.length} server steps, a ${a.prompt.split("\n").length}-line prompt, ${a.symptoms.length} symptoms, ${a.modes.length} settings`);
  for (const n of a.needs) console.log(`  need: ${n.title.replace(/<[^>]+>/g, "")} | ${n.html.replace(/<[^>]+>/g, "").slice(0, 90)}`);
}
