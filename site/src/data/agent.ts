/**
 * The agent path, per track: what to have ready, the prompt to paste, and what to expect.
 * "What to expect" is not a transcript: an agent's own screen looks different. It lists, in order, what the
 * agent does on its own and where it stops for the reader, as the skill's reference files
 * (skills/self-host-buzz/references) tell the agent to: compose.md and kubernetes.md.
 * Text may contain {{KEYS}} from values.ts and simple inline HTML.
 */
import type { Track } from "../lib/values";

export type ExpectIcon = "ask" | "agent" | "key" | "join" | "phone" | "dns" | "clock" | "lock";
export interface Expect {
  who: "agent" | "you";
  icon: ExpectIcon;
  t: string;
  /** shown on the reader's own rows; the agent's rows show their title only */
  d: string;
  /** labelled "It asks you" rather than "You" */
  ask?: boolean;
  /** a step that doesn't always happen */
  note?: "optional" | "if needed";
}

export interface AgentTrack {
  /**
   * What the reader has before asking, each a chip under Before you start (the owner's pick of 2026-11-24).
   * `t` starts with the bold name the chip shows; `key` is what the chip opens to first, when it isn't the
   * rest of `t`; `warn` and `more` fold out under it.
   */
  ready: { t: string; key?: string; warn?: { label: string; t: string }; more?: { label: string; t: string } }[];
  prompt: string;
  expect: Expect[];
}

type Ready = AgentTrack["ready"][number];
// The stable launch release is v1.0.0; /releases/latest excludes newer previews.
const DESKTOP = "https://github.com/block/buzz-app/releases/latest";
const ALIASES = "https://github.com/block/buzz/pull/5410";

// the skill's scripts run where the agent runs: python3, bash and curl (SKILL.md compatibility: macOS
// or Linux). The agent works as root on the server, so its approval prompts are the reader's brake.
const AGENT: Ready = {
  t: "<b>A coding agent</b> on your Mac or Linux computer: Claude Code, Codex or Goose. Windows isn't covered yet.",
  key: "Use Claude Code, Codex or Goose on your Mac or Linux computer. Windows isn't covered yet. Keep your agent's approval prompts on.",
  more: {
    label: "What it needs",
    t: "The skill runs scripts on your computer with <code>python3</code>, <code>bash</code> and <code>curl</code>. Most Linux systems have all three; install any that's missing. On a Mac, if <code>python3</code> asks you to install developer tools, run <code>xcode-select --install</code> first. Use a capable model: small, fast models tend to stop after every step. Keep your agent's approval prompts on, since it runs commands with admin rights, and keep cloud tokens it doesn't need off this computer.",
  },
};
// Stable v1.0.0 offers signed macOS builds for Apple Silicon and Intel, an unsigned Windows
// installer, and Linux x64 deb and AppImage builds (Ubuntu 24.04).
const APP: Ready = {
  t: "<b>Buzz</b> on the computer you'll use it on. You join from it once the relay runs.",
  key: `Install it on the computer you'll use it on, from <a href="${DESKTOP}">Block's latest stable release</a>. You join from it once the relay runs.`,
  more: {
    label: "Which computers it runs on",
    t: "Buzz 1.0 has builds for a Mac with macOS 12 or later (Apple Silicon or Intel), Windows x64 and Linux x64 (Ubuntu 24.04 deb or AppImage). The Windows installer isn't signed yet, so Windows warns before it runs.",
  },
};
// decision 2 (owner's call of 2026-11-23): the skill makes the owner's key on this computer with nak, the
// open-source Nostr tool, and prints only its npub. Buzz 1.0 makes a key only with a Builderlab account (block/buzz-app#2579), which can back it
// up with Block (#2325); Settings opens only once first run ends, so that route quits before a community.
const OWNER_KEY: Ready = {
  t: "<b>Your key</b>, your identity in Buzz. Your agent makes it with nak and shows its npub, your public ID, which makes you the owner.",
  key: "It's your identity in Buzz. Your agent makes it with nak and shows its npub, your public ID, which makes you the owner. Save the key in your password manager once you've joined.",
  more: {
    label: "How it works",
    t: "Your agent makes the key on this computer with <a href=\"https://github.com/fiatjaf/nak\">nak</a>, the open-source Nostr command-line tool, after it asks to install it. The key goes into a file only you can read, and only its npub shows. You join by dropping that file into Buzz. Then copy the key from <b>Settings</b>, <b>Identity</b>, the Buzz ID card’s <b>More options</b> (…), the masked private-key field, then <b>Copy</b> into your private password-manager vault. Verify that the saved entry is recoverable before deleting the file, and clear the copied key from the clipboard. Avoid shared clipboard/history tools. You need the key to use Buzz on another computer. Already have a key in Buzz? Type its npub into the Running on box: choose <b>Copy Buzz ID</b> on the card in <b>Settings</b>, <b>Identity</b> (press ⌘, or Ctrl+, on Windows and Linux). The other way to get a key is a Builderlab account, which is Block's: Block can keep a copy of the key, and creating the account asks for your details. For that, choose <b>I'm new to Buzz</b> on Buzz's first screen. When Buzz asks for a community, quit it, open it again, choose <b>Continue without signing in</b> and choose Copy Buzz ID in Settings, Identity to copy your npub.",
  },
};
// a first connection asks to trust the fingerprint, which an agent's shell can't answer (SKILL.md, SSH to a server)
const SSH = (machine: string, address: string): Ready => ({
  t: `<b>SSH access</b> to the ${machine} with a key, as root or a user with passwordless <code>sudo</code>.`,
  key: `You need a key that logs in as root, or as a user with passwordless <code>sudo</code>. Before you ask your agent, run <code>ssh &lt;user&gt;@&lt;${address}&gt; true</code> once yourself, and type <b>yes</b> when SSH asks to trust the ${machine}.`,
  more: {
    label: "Why, and what if it asks for a passphrase",
    t: `Your agent can't answer SSH's question about the ${machine}'s fingerprint, so its first connection would fail. If the command also asks for a passphrase, or needs a key file (AWS gives you a <code>.pem</code> file), run <code>chmod 400 &lt;key file&gt;</code> and <code>ssh-add &lt;key file&gt;</code> first, so your agent can use the key without asking.`,
  },
});
/** The address is the community's for good (block/buzz#4952): say so where the reader picks it, and why. */
const FOREVER = (what: string, extra = ""): { label: string; t: string } => ({
  label: `The ${what} can't be changed later`,
  t: `Buzz stores your community under this exact address. If you switch to a different ${what} later, the relay starts a new, empty community there, and your messages, channels and members stay behind at the old address.${extra ? ` ${extra}` : ""} An open pull request to Buzz, <a href="${ALIASES}">block/buzz#5410</a>, would let a community answer on a second address, but it isn't merged. Until it is, pick one you're happy to keep.`,
});
/** The A record: where it points, and what breaks it (Cloudflare's proxy, a stray AAAA record, a cached old address). */
const DNS = (target: string, when = "Add the record before you ask your agent, and before you open the address anywhere") => ({
  label: "How to add the A record",
  t: `Open the DNS settings wherever your domain is managed: your registrar, Cloudflare or similar. Add an A record whose name is the part before your domain (<code>buzz</code> for <code>buzz.example.org</code>) and whose value is ${target}. On Cloudflare, set Proxy status to <b>DNS only</b>. If the name has an AAAA record that isn't the server's, delete it. ${when}: if the name pointed somewhere before, such as a wildcard record or a parked page, your computer can keep the old address for 30 minutes or more. No domain yet? Buy one from any registrar, or use a subdomain of a domain you own.`,
});
/** The clouds people name, and each one's catch. A private server opens no ports, so it skips those. */
const CLOUDS = (open: boolean) => ({
  label: "Notes for four common providers",
  t: `<dl class="ag-clouds">
    <dt>DigitalOcean</dt><dd>A Basic Droplet with 4 GB of RAM.${open ? " Its IP address doesn't change, and nothing blocks ports 80 and 443 unless you add a Cloud Firewall." : ""}</dd>
    <dt>Hetzner</dt><dd>A CX or CPX server (x86), not CAX (ARM), with 4 GB of RAM. If they show as unavailable, try another location. Keep its IPv4 address when you create it: GitHub, where the install downloads from, has no IPv6.</dd>
    <dt>AWS</dt><dd>An x86 instance with 4 GB of RAM, such as <code>t3.medium</code>, not Graviton (<code>t4g</code>). Set its storage to 20 GB; the default is 8.${open ? " In its security group, allow HTTP and HTTPS. Attach an Elastic IP, or the address changes whenever the instance stops." : ""} You log in as <code>ubuntu</code>.</dd>
    <dt>Google Cloud</dt><dd>An x86 machine with 4 GB of RAM, such as <code>e2-medium</code>. Make its boot disk 20 GB; the default is 10.${open ? " Tick Allow HTTP traffic and Allow HTTPS traffic, and reserve a static external IP address." : ""}</dd>
  </dl>`,
});

// compose.md 2P and kubernetes.md P1: the reader does these in the Tailscale admin console
const PRIVATE_READY: Ready[] = [
  { t: "<b>HTTPS on in Tailscale</b>: in the admin console, <b>DNS</b>, then <b>Enable HTTPS</b>. It lists the relay's name in public certificate logs." },
  {
    t: "<b>A Tailscale auth key</b> in a file only you can read.",
    more: {
      label: "How to make it",
      t: "In the Tailscale admin console, open <b>Settings</b>, <b>Keys</b>, and create an auth key with <b>Ephemeral</b> off, since an ephemeral machine is removed from your network when it goes offline, and <b>Pre-approved</b> on if your tailnet requires device approval. A tag from your access policy on the key keeps the server from dropping off when its key expires. Save it to a file and run <code>chmod 600 &lt;file&gt;</code>.",
    },
  },
];
const TS_HERE: Ready = { t: "<b>Tailscale on this computer</b>, signed in to the same tailnet. Your agent checks the relay from here, and you join from here." };
const TS_NAME: Ready = {
  t: "<b>The relay's Tailscale name</b>, like <code>buzz.your-tailnet.ts.net</code>. The skill names the machine <code>buzz</code>, so the name is <code>buzz</code> followed by your tailnet's DNS name, which the DNS page of Tailscale's admin console shows.",
  warn: FOREVER("name", "Renaming the machine or your tailnet later changes it too, and a private community can't add a public address later."),
};

// compose.md step 6, kubernetes.md step 5: the reader prints the key in their own terminal, never in the conversation
const KEY = (cmd: string, where = ""): Expect => ({
  who: "you",
  icon: "key",
  t: "Save the relay key",
  d: `Run the <code>${cmd}</code> command it gives you in your own terminal${where}, and save the key in your password manager. It's your community's permanent identity.`,
});
const SSH_KEY = KEY("ssh");
const KUBE_KEY = KEY("kubectl", ", with the same <code>KUBECONFIG</code>");
const INSTALL: Expect = {
  who: "agent",
  icon: "agent",
  t: "Installs Docker and Buzz",
  d: "Block's Compose bundle. It writes the passwords and the relay key on the server without printing them.",
};
const JOIN = (d: string): Expect => ({ who: "you", icon: "join", t: "Join from Buzz", d });
/**
 * Buzz 1.0's first run (block/buzz-app#2579): Join with an invite link (Other options before 1.0.11,
 * block/buzz-app#4531) finds a community by its address, then a self-hosted one offers Use an existing
 * key (an nsec, pasted or a dropped file) or Sign in with Builderlab. Later communities come from the
 * community button's Join a community.
 */
const JOIN_IN = (url: string) =>
  `On Buzz's first screen, choose <b>Join with an invite link</b>, paste ${url} and choose <b>Continue</b>. Choose <b>Use an existing key</b>, paste your key or drop its file there, then <b>Continue with this key</b> and <b>Join</b>. With a Builderlab account, choose <b>Sign in with Builderlab</b> instead. Already in a community? It's <b>Join a community</b>, under the community button.`;
const JOIN_AT = (url: string) => JOIN(JOIN_IN(`<code>${url}</code>`));
const TS_JOIN = JOIN(`Turn Tailscale on. ${JOIN_IN("<code>{{RELAY_URL}}</code>")}`);
const PHONE = (d: string): Expect => ({ who: "you", icon: "phone", t: "Pair your phone", d, note: "optional" });
// the computer sends the identity only after Codes match (block/buzz-app#1597); notifications need the phone app 0.25 or later.
// The code pairs the community open on the computer: the second Phala test's phone got the other community until it was open.
const PAIR =
  "On your computer, with this community open: <b>Settings</b>, <b>Mobile app</b>. On your phone: <b>Add community</b>, then scan the code. Type the six digits if the phone asks, or check that they match, then choose <b>Codes match</b> on your computer. Pairing copies your key to the phone, so pair where nobody else can see your screen. An iPhone with Buzz 0.25 or later then gets notifications for direct messages and mentions through Block's gateway, which sees no message text. Android gets none yet.";
const QUICKSTART = "Its quickstart profile: Postgres, Redis and file storage inside the cluster.";
/** kubernetes.md: the quickstart is the chart's evaluation profile, and GitOps tools rotate its generated relay key. */
const QUICKSTART_NOTE = {
  label: "Before a team relies on it",
  t: "Your agent installs the chart's quickstart profile, which Block calls an evaluation profile: Postgres, Redis and file storage run in the cluster, one of each. Backups do not make this production-ready or highly available. The advanced production profile needs managed Postgres, Redis and S3 plus recovery design. Argo CD and Flux are supported upstream with stable, externally managed secrets; do not use this generated-secret quickstart unchanged.",
};

// compose.md, server mode: confirm the URL and ports (SKILL.md rules 2 and 4), steps 1 to 5, the key (6), then 7 to 11
const SERVER: Expect[] = [
  { who: "you", ask: true, icon: "ask", t: "Confirm the domain", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later, and that the server takes connections on ports 80 and 443 from the internet." },
  INSTALL,
  SSH_KEY,
  { who: "agent", icon: "agent", t: "Starts the relay and checks it", d: "It checks HTTPS, joining and chats, that notifications are turned on, the closed ports, and that you're the owner." },
  JOIN_AT("{{RELAY_URL}}"),
  PHONE(PAIR),
];

// compose.md, private mode: join the tailnet (2P), key expiry only without a tag, confirm the name before step 8
const PRIVATE: Expect[] = [
  { who: "agent", icon: "agent", t: "Joins your Tailscale network", d: "It signs the server in with the auth key from your file, without printing the key." },
  {
    who: "you",
    icon: "clock",
    t: "Turn off key expiry",
    d: "Only if your auth key has no tag: in the admin console, the server's menu, <b>Disable key expiry</b>. Otherwise it drops off your network when the key expires.",
    note: "if needed",
  },
  { who: "you", ask: true, icon: "ask", t: "Confirm the name", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later." },
  INSTALL,
  SSH_KEY,
  { who: "agent", icon: "agent", t: "Starts the relay and checks it", d: "It checks HTTPS through Tailscale, joining and chats, that notifications are turned on, that no ports are open to the internet, and that you're the owner." },
  TS_JOIN,
  PHONE(`${PAIR} Your phone needs Tailscale on.`),
];

// confidential-vm.md: what this setup gives up, as its tip beside Which cloud? says (cloud.ts)
const CVM_LIMITS =
  "No SSH, and logs stay off, because turning them on publishes them. No backups: deleting the server deletes the community, and an upgrade can't be undone. You trust Intel's chip and Phala's key service, and it isn't built to stop someone with physical access to the server. Attackers got into Phala's systems twice in 2026: in November they stole an old master key of its key service, and Phala replaced it.";
const PHALA: Ready = {
  t: "<b>A Phala Cloud account</b> with billing set up. Your agent rents the server there once you say yes.",
  key: `Make it at <a href="https://cloud.phala.com">cloud.phala.com</a>. The server costs about $0.12 an hour, billed by the minute, so about $87 a month, until you delete it. You sign your computer in to Phala yourself, in your browser.`,
  more: { label: "What you give up", t: CVM_LIMITS },
};
const PHALA_PRIVATE: Ready = {
  ...PHALA,
  more: {
    label: "What you give up",
    t: `Every member runs Tailscale, phones included, and a phone runs one VPN at a time. The Tailscale name is the community's address for good. ${CVM_LIMITS}`,
  },
};
const DOCKER_NODE: Ready = { t: "<b>Docker and Node.js</b> on your computer. Docker combines the files, and Node.js runs Phala's command-line tool. Nothing runs in Docker on your computer." };
// confidential-vm.md 4P: the tag turns off the server's key expiry, since it has no shell to sign in again.
// The reader pastes the key into the private file in their own terminal, never into the conversation.
const CVM_TS_KEY: Ready = {
  t: "<b>A Tailscale auth key</b>, reusable and tagged <code>tag:buzz</code>. Your agent asks for it partway through, and you add it to the server's private file yourself.",
  more: {
    label: "How to make it",
    t: `In the Tailscale admin console, under <b>Access controls</b>, add <code>"tag:buzz": ["autogroup:admin"]</code> to <code>tagOwners</code>. Unless your policy already allows everything, add a grant that lets <code>autogroup:member</code> reach <code>tag:buzz</code> on <code>tcp:443</code>. Then, under <b>Settings</b>, <b>Keys</b>, generate an auth key: <b>Reusable</b>, with the tag <code>tag:buzz</code>, not <b>Ephemeral</b>, and <b>Pre-approved</b> if your tailnet requires device approval. The tag turns off the server's key expiry.`,
  },
};
// confidential-vm.md 3P: the reader picks the first part of the name, and the skill checks that it's free
const CVM_TS_NAME: Ready = {
  ...TS_NAME,
  t: "<b>The relay's Tailscale name</b>, like <code>buzz.your-tailnet.ts.net</code>: a first part you pick, such as <code>buzz</code>, then your tailnet's DNS name, which the DNS page of Tailscale's admin console shows.",
};
const CVM_FILES = (which: string): Expect => ({
  who: "agent",
  icon: "agent",
  t: "Writes the files and the passwords",
  d: `Block's Compose file and the guide's Phala files ${which}, combined into one, with every image pinned. The passwords and the relay key go in a private file on your computer, unprinted.`,
});
const PHALA_IN: Expect = { who: "you", icon: "lock", t: "Sign in to Phala", d: "It runs Phala's sign-in, which opens your browser. You sign in there yourself." };
const RENT: Expect = { who: "you", ask: true, icon: "ask", t: "Approve the server", d: "It asks before it rents the server, which costs about $0.12 an hour until you delete it." };
// confidential-vm.md: sign in (1), the domain (3), the files and passwords (2 to 5), the key, the server (6), DNS (7)
const CVM_EXPECT: Expect[] = [
  PHALA_IN,
  { who: "you", ask: true, icon: "ask", t: "Confirm the domain", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later." },
  CVM_FILES("for your domain"),
  KEY("grep"),
  RENT,
  { who: "you", icon: "dns", t: "Add two DNS records", d: "A CNAME and a TXT record. Add them as soon as your agent gives you the values. On Cloudflare, set both to <b>DNS only</b>." },
  {
    who: "agent",
    icon: "agent",
    t: "Checks the relay",
    d: "Once the server has its certificate, it checks HTTPS, joining and chats, and that notifications are turned on. With the records in right away, that's about three minutes. If the server looked before they existed, it can take half an hour, and after that your agent restarts it once.",
  },
  JOIN_AT("{{RELAY_URL}}"),
  PHONE(PAIR),
];
// confidential-vm.md, private: the name (3P), the files and passwords (2 to 5P), the Tailscale key (4P), the server (6), the check (7P)
const CVM_PRIVATE_EXPECT: Expect[] = [
  PHALA_IN,
  { who: "you", ask: true, icon: "ask", t: "Confirm the name", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later." },
  CVM_FILES("for a private network"),
  KEY("grep"),
  {
    who: "you",
    icon: "key",
    t: "Add your Tailscale key",
    d: "It asks you to set up the tag and the auth key in Tailscale's admin console. Then run the command it gives you in your own terminal, and paste the key there. It goes into the private file, unprinted, and your agent never sees it.",
  },
  RENT,
  {
    who: "agent",
    icon: "agent",
    t: "Checks the relay",
    d: "Once the server is on your Tailscale network, it checks HTTPS through Tailscale, joining and chats, that notifications are turned on, and that nothing answers on Phala's own address for the server.",
  },
  TS_JOIN,
  PHONE(`${PAIR} Your phone needs Tailscale on.`),
];

// confidential-vm-aws.md: what this setup gives up, as its tip beside Which cloud? says (cloud.ts)
const AWS_LIMITS =
  "The disk key stays on your computer, so after every restart the community stays down until you unlock it. The chip's proof covers the firmware AWS starts the server with, not its disk: AWS could change the disk to catch your key at the next unlock. You trust AMD's chip and AWS, and it isn't built to stop someone with physical access to the server.";
// confidential-vm-aws.md step A1: a paid plan, and `aws login` in the reader's own browser
const AWS: Ready = {
  t: "<b>An AWS account</b> on a paid plan, and the AWS CLI on your computer. Your agent rents the server there once you say yes.",
  key: `The free plan doesn't offer these servers. Install the <a href="https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html">AWS CLI</a>, version 2.32 or later. The server costs about $76 a month, billed by the second, until you delete it. You sign your computer in to AWS yourself, in your browser.`,
  more: { label: "What you give up", t: AWS_LIMITS },
};
const AWS_PRIVATE: Ready = {
  ...AWS,
  more: {
    label: "What you give up",
    t: `Every member runs Tailscale, phones included, and a phone runs one VPN at a time. The Tailscale name is the community's address for good. ${AWS_LIMITS}`,
  },
};
// confidential-vm-aws.md step A5: the reader saves the disk key; the agent never prints it
const VAULT: Ready = {
  t: "<b>A password manager</b> for the disk key. Your agent makes the key on your computer, and you save a copy.",
  warn: { label: "Lose it and the community is gone", t: "The key exists only on your computer and in your password manager. Without it, nobody can unlock the disk, AWS included." },
};
const AWS_IN: Expect = { who: "you", icon: "lock", t: "Sign in to AWS", d: "It runs <code>aws login</code>, which opens your browser. You sign in there yourself." };
const AWS_RENT: Expect = { who: "you", ask: true, icon: "ask", t: "Approve the server", d: "It asks before it rents the server, with SEV-SNP on, which costs about $76 a month until you delete it." };
const PROOF: Expect = {
  who: "agent",
  icon: "agent",
  t: "Checks the chip's proof",
  d: "On your computer, before any key goes in: SEV-SNP is on, AMD signed the report, and the report measures AWS's published firmware.",
};
const DISK_KEY: Expect = {
  who: "you",
  icon: "key",
  t: "Save the disk key",
  d: "Your agent encrypts Buzz's disk with a key made on your computer. Run the <code>base64</code> command it gives you in your own terminal, and save the line in your password manager.",
};
const UNLOCK: Expect = {
  who: "you",
  icon: "lock",
  t: "Unlock after every restart",
  d: "After a restart, Buzz stays down until you ask your agent to check the proof again and unlock the disk. AWS emails you before its planned maintenance.",
};
// confidential-vm-aws.md A1 to A5, then compose.md in server mode
const AWS_EXPECT: Expect[] = [
  AWS_IN,
  { who: "you", ask: true, icon: "ask", t: "Confirm the domain", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later." },
  AWS_RENT,
  { who: "you", icon: "dns", t: "Point your domain at the server", d: "An A record for <code>{{DOMAIN}}</code> to the address your agent gives you. On Cloudflare, set it to <b>DNS only</b>." },
  PROOF,
  DISK_KEY,
  INSTALL,
  SSH_KEY,
  SERVER[3],
  JOIN_AT("{{RELAY_URL}}"),
  PHONE(PAIR),
  UNLOCK,
];
// confidential-vm-aws.md A1 to A5, then compose.md in private mode
const AWS_PRIVATE_EXPECT: Expect[] = [AWS_IN, AWS_RENT, PROOF, DISK_KEY, ...PRIVATE, UNLOCK];

export const AGENT_TRACKS: Record<Track, AgentTrack> = {
  "cvm-aws": {
    ready: [
      AWS,
      {
        t: "<b>A domain</b> whose DNS you can edit. You add an A record once the server runs.",
        warn: FOREVER("domain"),
        more: DNS("the server's address, which your agent gives you", "Add it when your agent gives you the address, and don't open the address anywhere before that"),
      },
      VAULT,
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay in a confidential VM on AWS, public on the internet. Region: us-east-2. Domain: {{DOMAIN}}. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: AWS_EXPECT,
  },
  "cvm-aws-private": {
    ready: [AWS_PRIVATE, ...PRIVATE_READY, TS_HERE, TS_NAME, VAULT, APP, OWNER_KEY, AGENT],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay in a confidential VM on AWS, reachable only on my Tailscale network. Region: us-east-2. Tailscale name: {{DOMAIN}}. A Tailscale auth key is in <key file>. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: AWS_PRIVATE_EXPECT,
  },
  vps: {
    ready: [
      {
        t: "<b>A server</b>: Ubuntu 24.04, x86, 4 GB of RAM, 20 GB of disk, ports 80 and 443 open.",
        key: "It needs Ubuntu 24.04, x86, 4 GB of RAM and 20 GB of disk, with ports 80 and 443 open. Any provider works if the server matches this.",
        more: CLOUDS(true),
      },
      SSH("server", "server IP"),
      { t: "<b>A domain</b> with an A record pointing at the server.", warn: FOREVER("domain"), more: DNS("the server's public IPv4 address") },
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay on my server, public on the internet. It's a fresh Ubuntu 24.04 VPS; SSH in as <user>@<server IP>. Domain: {{DOMAIN}}. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: SERVER,
  },
  cvm: {
    ready: [
      PHALA,
      DOCKER_NODE,
      {
        t: "<b>A domain</b> whose DNS you can edit. You add two records once the server runs.",
        warn: FOREVER("domain"),
        more: {
          label: "Which records",
          t: "A CNAME that points your name at Phala's gateway, and a TXT record that names your server. Your agent gives you both values once the server runs. Add them right away: the server looks for them about a minute after it starts. On Cloudflare, set both to <b>DNS only</b>.",
        },
      },
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay in a confidential VM on Phala Cloud, public on the internet. Domain: {{DOMAIN}}. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: CVM_EXPECT,
  },
  "cvm-private": {
    ready: [PHALA_PRIVATE, DOCKER_NODE, PRIVATE_READY[0], CVM_TS_KEY, TS_HERE, CVM_TS_NAME, APP, OWNER_KEY, AGENT],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay in a confidential VM on Phala Cloud, reachable only on my Tailscale network. Tailscale name: {{DOMAIN}}. I'll add the Tailscale auth key myself when you ask. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: CVM_PRIVATE_EXPECT,
  },
  "own-public": {
    ready: [
      { t: "<b>A Linux machine you own</b>: Ubuntu 24.04, x86, 4 GB of RAM, 20 GB of disk, a fixed address on your home network." },
      SSH("machine", "machine address"),
      {
        t: "<b>Port forwarding</b>: your router sends ports 80 and 443 to the machine.",
        more: {
          label: "If it doesn't work",
          t: "Many home internet providers share one public address among customers (CGNAT), and then no port forwarding reaches you. Ask your provider for a public IPv4 address, or use a VPS or a private network instead.",
        },
      },
      { t: "<b>A domain</b> with an A record pointing at your home's public IP address.", warn: FOREVER("domain"), more: DNS("your home's public IPv4 address") },
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay on my own machine, public on the internet. It runs Ubuntu 24.04, and ports 80 and 443 are forwarded to it; SSH in as <user>@<machine address>. Domain: {{DOMAIN}}. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: SERVER,
  },
  practice: {
    ready: [{ t: "<b>Docker Desktop</b> on a Mac, or Docker on Linux, running, with nothing else using ports 80 and 443. On Windows, the local test isn't covered yet." }, APP, OWNER_KEY, AGENT],
    prompt: "Use the self-host-buzz skill to set up a local test Buzz relay on this machine. {{OWNER}} The skill is at {{SKILL_URL}}.",
    // compose.md step 1: old buzz-prod volumes are removed only after asking; local tests skip the key copy.
    // Step 12: Buzz 1.0 joins only https and wss, so the reader trusts Caddy's local authority, with their password.
    expect: [
      {
        who: "you",
        ask: true,
        icon: "ask",
        t: "Remove an earlier test's data",
        d: "If an earlier local test left Docker volumes starting with <code>buzz-prod</code>, it asks before deleting them.",
        note: "if needed",
      },
      { who: "agent", icon: "agent", t: "Writes the keys and starts the relay", d: "At <code>https://localhost</code>, through Caddy, the web server in Buzz's bundle. Phones can't pair with a local test." },
      {
        who: "you",
        icon: "lock",
        t: "Trust the local certificate",
        d: "Run the <code>sudo</code> command it gives you in your own terminal: Buzz joins only addresses your computer trusts. Your computer then accepts any certificate made with this test's authority, whose key stays in Docker on this computer, until you remove it; your agent gives you the commands.",
      },
      JOIN_AT("wss://localhost"),
    ],
  },
  "vps-private": {
    ready: [
      {
        t: "<b>A server</b>: Ubuntu 24.04, x86, 4 GB of RAM, 20 GB of disk. Nothing open to the internet but SSH.",
        key: "It needs Ubuntu 24.04, x86, 4 GB of RAM and 20 GB of disk, with nothing open to the internet but SSH. Any provider works if the server matches this.",
        more: CLOUDS(false),
      },
      SSH("server", "server IP"),
      ...PRIVATE_READY,
      TS_HERE,
      TS_NAME,
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay on my server, reachable only on my Tailscale network. It's a fresh Ubuntu 24.04 VPS; SSH in as <user>@<server IP>. Tailscale name: {{DOMAIN}}. A Tailscale auth key is in <key file>. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: PRIVATE,
  },
  "own-private": {
    ready: [
      { t: "<b>A Linux machine you own</b>: Ubuntu 24.04, x86, 4 GB of RAM, 20 GB of disk." },
      SSH("machine", "machine address"),
      ...PRIVATE_READY,
      TS_HERE,
      TS_NAME,
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to set up a Buzz relay on my own machine, reachable only on my Tailscale network. It runs Ubuntu 24.04; SSH in as <user>@<machine address>. Tailscale name: {{DOMAIN}}. A Tailscale auth key is in <key file>. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: PRIVATE,
  },
  // kubernetes.md: confirm the URL (SKILL.md rule 4), step 1 (costs), 2 (DNS), 3 and 4 (install), 5 (the key), 6 (checks)
  k8s: {
    ready: [
      {
        t: "<b>A Kubernetes cluster</b> with one x86 node, and <code>kubectl</code> and <code>helm</code> on this computer connected to it, with the same <code>KUBECONFIG</code> for every command.",
        more: QUICKSTART_NOTE,
      },
      { t: "<b>An ingress controller and cert-manager.</b> If either is missing, your agent can install Traefik, cert-manager or both, once you approve a load balancer's cost." },
      {
        t: "<b>A domain.</b> Your agent gives you the address to point it at.",
        warn: FOREVER("domain"),
        more: DNS("the load balancer address your agent gives you (on AWS, the load balancer has a name instead: add a CNAME record to it)", "Add it when your agent gives you the address, and don't open the address anywhere before that"),
      },
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt: "Use the self-host-buzz skill to install Buzz on my Kubernetes cluster with Block's Helm chart, public on the internet. Domain: {{DOMAIN}}. Keep the values file in <folder>. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: [
      { who: "you", ask: true, icon: "ask", t: "Confirm the domain", d: "It asks you to confirm <code>{{DOMAIN}}</code>, which can't be changed later." },
      { who: "you", ask: true, icon: "ask", t: "Approve the costs", d: "Four storage volumes, and a load balancer if it installs Traefik and cert-manager." },
      { who: "you", icon: "dns", t: "Point your domain at the load balancer", d: "An A record for <code>{{DOMAIN}}</code> to the address it gives you; on AWS, a CNAME record to its name." },
      { who: "agent", icon: "agent", t: "Installs Buzz with Block's Helm chart", d: QUICKSTART },
      KUBE_KEY,
      { who: "agent", icon: "agent", t: "Checks it", d: "It checks the HTTPS certificate, and that you're the owner." },
      JOIN_AT("{{RELAY_URL}}"),
      PHONE(PAIR),
    ],
  },
  // kubernetes.md, private network: P2 (operator), P3 (the name, confirmed), P4 (install), the key, checks
  "k8s-private": {
    ready: [
      {
        t: "<b>A Kubernetes cluster</b> with one x86 node, and <code>kubectl</code> and <code>helm</code> on this computer connected to it, with the same <code>KUBECONFIG</code> for every command. No ingress or load balancer needed.",
        more: QUICKSTART_NOTE,
      },
      {
        t: "<b>Tailscale, prepared</b>: HTTPS on, two tags in the access policy, and an OAuth client whose ID and secret are in two files only you can read.",
        more: {
          label: "What to set up",
          t: "In the Tailscale admin console: <b>DNS</b>, <b>Enable HTTPS</b>, which lists the relay's name in public certificate logs. In the access policy's <code>tagOwners</code>: <code>tag:k8s-operator</code> owned by <code>autogroup:admin</code>, and <code>tag:k8s</code> owned by <code>tag:k8s-operator</code>; unless your policy allows everything, also a grant from <code>autogroup:member</code> to <code>tag:k8s</code> on <code>tcp:443</code>. Then an OAuth client with Write on Services, Devices and Auth Keys, tagged <code>tag:k8s-operator</code>. Save its ID and its secret in two files only you can read, with no newline at the end, which would break the sign-in: <code>printf '%s' '&lt;value&gt;' &gt; &lt;file&gt;</code>.",
        },
      },
      { t: "<b>Tailscale on this computer</b>, on the same tailnet and using Tailscale's DNS. Your agent checks the relay from here, and you join from here." },
      TS_NAME,
      APP,
      OWNER_KEY,
      AGENT,
    ],
    prompt:
      "Use the self-host-buzz skill to install Buzz on my Kubernetes cluster, reachable only on my Tailscale network. Name: {{DOMAIN}}. The OAuth client's ID and secret are in <ID file> and <secret file>. Keep the values file in <folder>. {{OWNER}} The skill is at {{SKILL_URL}}.",
    expect: [
      { who: "agent", icon: "agent", t: "Sets up Tailscale's Kubernetes operator", d: "With your OAuth client, without printing its secret." },
      { who: "you", ask: true, icon: "ask", t: "Confirm the name", d: "It asks you to confirm <code>wss://{{DOMAIN}}</code>, which can't be changed later; renaming your tailnet would change it too." },
      { who: "you", ask: true, icon: "ask", t: "Approve the costs", d: "The quickstart profile's four storage volumes. A company also pays Tailscale for each person, from $8 a month." },
      { who: "agent", icon: "agent", t: "Installs Buzz with Block's Helm chart", d: QUICKSTART },
      KUBE_KEY,
      { who: "agent", icon: "agent", t: "Checks it", d: "It checks that no ports are open to the internet, and that you're the owner." },
      TS_JOIN,
    ],
  },
};

/* ── a running relay: people, backups, restore, upgrades ── */
/*
 * Each prompt starts with which relay and how the agent reaches it, so it works in a new
 * conversation, then names the skill and the task. "What happens" follows operations.md, per setup.
 * <name> is a blank the reader fills in (lib/blanks.ts); {{DOMAIN}} comes from the Running on box.
 */
export type OpTask = "backup" | "restore" | "upgrade";
export const OP_TASKS: Record<OpTask, { ask: string }> = {
  backup: { ask: "back it up." },
  restore: { ask: "restore it from its backup." },
  upgrade: { ask: "back it up, then upgrade it to the image the skill recommends." },
};

/**
 * Prompts for one change at a time, beyond the three operations (the owner's ask of 2026-11-24). The skill
 * holds the steps: operations.md's "To approve each agent yourself" asks the user which agents to keep and
 * adds them as members before it changes the setting.
 */
export type AskKey = "agent-approve" | "audit-read";
export const OP_ASKS: Record<AskKey, string> = {
  "audit-read": "show me the 50 newest entries of the relay's audit log, which is the audit_log table in its database. For each one, show when, who as an npub, what, and which object. Change nothing.",
  "agent-approve": "make the relay admit only agents I add as members. Before you change the setting, ask me which agents to keep, and add them as members.",
};

const SSH_VPS = "My Buzz relay is at {{DOMAIN}}. It runs on a VPS. SSH in as <user>@<server IP>.";
const SSH_OWN = "My Buzz relay is at {{DOMAIN}}. It runs on my own machine. SSH in as <user>@<machine address>.";
const KUBE = "My Buzz relay is at {{DOMAIN}}. It runs on my Kubernetes cluster. The Helm values file is in <folder>.";
const PHALA_VM = "My Buzz relay is at {{DOMAIN}}. It runs in a confidential VM on Phala Cloud named buzz, with no SSH.";
const AWS_VM = "My Buzz relay is at {{DOMAIN}}. It runs in a confidential VM on AWS; its SSH key, disk key and address are in ~/buzz-aws on this computer.";
/** The start of every operations prompt: which relay, and how the agent reaches it. */
export const OP_WHERE: Record<Track, string> = {
  vps: SSH_VPS,
  "vps-private": SSH_VPS,
  cvm: PHALA_VM,
  "cvm-private": PHALA_VM,
  "cvm-aws": AWS_VM,
  "cvm-aws-private": AWS_VM,
  "own-public": SSH_OWN,
  "own-private": SSH_OWN,
  practice: "My Buzz relay is a local test on this machine.",
  k8s: KUBE,
  "k8s-private": KUBE,
};

/** One row of "What happens": the agent on its own (gray), or a stop for the reader (chartreuse). */
export interface OpStep {
  who: "agent" | "you";
  icon: ExpectIcon;
  t: string;
}
export interface OpDetail {
  why: string;
  /** What happens, for the task your agent does: upgrades */
  steps?: OpStep[];
  /** the skill has no steps for it on this setup: no prompt, only the why */
  manual?: boolean;
}
export type OpSetup = "compose" | "k8s" | "cvm";
export const opSetup = (t: Track): OpSetup => (t === "k8s" || t === "k8s-private" ? "k8s" : t === "cvm" || t === "cvm-private" ? "cvm" : "compose");
/** A task worded for one kind of setup: a confidential VM has no backup to take before an upgrade. */
export const OP_TASK_ASKS: Partial<Record<OpSetup, Partial<Record<OpTask, string>>>> = {
  cvm: { upgrade: "upgrade it to the image the skill recommends, as the Confidential VM section of references/operations.md says." },
};

const UPGRADE_WHY =
  "Back up first. The relay changes its database when it starts on a new image. Going back to the old image then means restoring the backup, and you lose anything posted after it.";
const agent = (t: string): OpStep => ({ who: "agent", icon: "agent", t });
const asks = (t: string): OpStep => ({ who: "you", icon: "ask", t });
/** Migration 0083 (block/buzz#8787) refuses duplicate public channel names; operations.md checks first, on Compose and Kubernetes. */
const RENAME = asks("If two public channels share a name, it asks you to rename one. The new image doesn't start while two channels share a name.");

/**
 * Backing up and restoring, as numbered steps for a person to run. `code` picks a command block from
 * the skill's own step (operations.md) by a command it contains, so the commands still come from the
 * skill, and a block added to the step doesn't shift the others.
 */
export interface FlowStep {
  t: string;
  d: string;
  code?: string;
}
const CHECK_BACK =
  "The block prints <code>restored</code> and starts Buzz. <code>./run.sh list-members</code> then lists the members from before, and your messages and files are back. Anything after the backup is gone, so add again anyone who joined since and make new invite links. If <code>restored</code> doesn't print, Buzz stays stopped. Read the Restore step in the skill's <code>operations.md</code> before you start it again.";
export const OP_FLOWS: Record<OpSetup, Partial<Record<"backup" | "restore", FlowStep[]>>> = {
  cvm: {},
  compose: {
    backup: [
      {
        t: "Run it where Buzz runs",
        d: "Run these commands from the bundle's folder, <code>buzz/deploy/compose</code>. Each backup gets its own folder, named for the date and time, such as <code>~/buzz-backup/2026-11-06-031500</code>. A second backup on the same day gets a folder of its own. <code>BACKUP</code> holds that folder's path. The block stops the relay while it copies the data, and members lose the connection for about half a minute.",
        code: "pg_dump",
      },
      { t: "Check it", d: "Run <code>ls -la \"$BACKUP\"</code>. It shows four files, and none of them is empty. The skill also checks that the file archive holds the uploads and that the database dump reads back. Buzz reconnects once the relay is back." },
      {
        t: "Keep it safe",
        d: "The backup holds every secret, the relay key included. Encrypt it, for example with <code>gpg --symmetric</code>, and keep a copy off the server.",
      },
    ],
    // operations.md: the backup is checked before anything is deleted, the empty volume after
    restore: [
      {
        t: "Check the backup",
        d: "Set <code>BACKUP</code> to the backup's folder, such as <code>BACKUP=~/buzz-backup/2026-11-06-031500</code>. <code>ls ~/buzz-backup</code> lists the folders. Before you change anything, check that <code>ls -la \"$BACKUP\"</code> shows four files and that none of them is empty. Then check that <code>grep '^RELAY_URL=' \"$BACKUP/env\"</code> shows this community's address. A backup from another install would swap your relay's identity and owner.",
      },
      {
        t: "Prepare the machine",
        d: "To restore onto the same server, stop Buzz and delete the data that the backup replaces. If you upgraded since the backup, first move the bundle back to the backup's version. To restore onto a new server, skip those commands. Stop the old server's relay if it still runs. Copy the backup's folder to the same path on the new server. Install Docker and get the bundle at the backup's version, with its edits, as the Compose setup's steps 3, 4 and 9 do. The skill reads that version from the backup's image. Don't start Buzz yet. Point your domain at the new server, and the moderation console's <code>admin.</code> address too if you set one up. The skill adds the console's route again.",
        code: "volume rm",
      },
      {
        t: "Restore the backup",
        d: "Run this from <code>buzz/deploy/compose</code>, with <code>BACKUP</code> set. First check that <code>docker volume ls -q --filter name=buzz-prod_buzz-postgres-data</code> prints nothing. If it prints a name, this server still has its data. Stop there. The block below prints <code>restored</code> and starts Buzz only if the database was empty and the backup went in whole.",
        code: "pg_restore",
      },
      { t: "Check it", d: CHECK_BACK },
    ],
  },
  k8s: {
    backup: [
      {
        t: "Run it",
        d: "Connect <code>kubectl</code> to the right cluster first. The block creates a private folder named for the date and time, and it refuses to overwrite an existing one. The relay keeps running, and the four copies are made one at a time. Together they aren't an atomic snapshot.",
        code: "pg_dump",
      },
      {
        t: "Check it",
        d: "Every command must succeed, and none of the four files may be empty. If an export fails, stop. The folder may hold partial files. Don't restore from it. Files that exist don't prove that recovery works.",
      },
      { t: "Keep it safe", d: "The Secret file holds the relay key. Encrypt the copies and keep one off this computer." },
    ],
  },
};

export const OP_DETAILS: Record<OpSetup, Record<OpTask, OpDetail>> = {
  // operations.md, Confidential VM: no SSH, so nothing copies the data out. An upgrade updates the same server
  // in place, which kept the data, the instance ID, the certificate and the relay key in the second Phala test.
  cvm: {
    backup: {
      why: "This guide doesn't cover backups on a confidential VM yet. There's no SSH, so nothing here can copy the data out. Deleting the server deletes the community.",
      manual: true,
    },
    restore: { why: "With no backups, there's nothing to restore on a confidential VM yet. A restart keeps the data.", manual: true },
    upgrade: {
      why: "There's no backup on a confidential VM, so an upgrade can't be undone. The relay changes its database when it starts on a new image.",
      steps: [
        asks("It asks for your OK before it changes the server."),
        agent("It builds the new file from the newer bundle and image, and goes through what changed with you."),
        agent("It updates the same server in place. Members lose the connection for about 90 seconds, and phones keep their notifications."),
        agent("It checks that it's still the same server, now running the new file, and that the relay passes its checks again."),
      ],
    },
  },
  compose: {
    backup: {
      why: "The backup saves the database, uploaded files, git repositories and the <code>.env</code> file into one folder. The <code>.env</code> file holds the passwords and the relay key.",
    },
    restore: {
      why: "A restore puts a backup back, on the same server or a new one. It replaces the relay's current data.",
    },
    upgrade: {
      why: UPGRADE_WHY,
      steps: [
        asks("It asks for your OK before the backup stops the relay."),
        RENAME,
        agent("It moves the relay to the image the skill recommends. Members lose the connection while the relay restarts, and database migrations can make that longer."),
        asks("If phone notifications are off, it asks whether you turned them off on purpose, and turns them on only if you say yes."),
        agent("It checks that the members and files are still there and that the relay answers."),
      ],
    },
  },
  k8s: {
    backup: {
      why: "On the chart's quickstart profile, this backup exports the database, the file bucket, the git volume and the relay Secret one at a time. That isn't a consistent snapshot, and it isn't a complete recovery procedure. For production, plan coordinated backups with your managed services, and practice restoring them.",
    },
    restore: {
      why: "This guide has no complete restore procedure for Kubernetes. Before a team uses the cluster, plan how you would restore the database, the file bucket, the git volume and the relay Secret together, and practice it.",
      manual: true,
    },
    upgrade: {
      why: "Back up first. The relay changes its database when it starts on a new image. This guide has no Kubernetes restore, so a failed upgrade may have no way back. Practice a restore before you upgrade a cluster a team uses.",
      steps: [
        asks("It asks for your OK before the backup."),
        RENAME,
        agent("It sets the image the skill recommends in your values file."),
        agent("It runs <code>helm upgrade</code> and waits until the relay is ready."),
        agent("It runs the install's checks again, the relay's image included."),
      ],
    },
  },
};
