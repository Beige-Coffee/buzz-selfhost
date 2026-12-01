/**
 * Buzz on Umbrel: the walkthrough's steps for each way members reach the community. The words follow the setup
 * page Buzz Relay ships (umbrel/setup-page/setup.py, page 1.1.0, on the umbrel branch), and every picture is a
 * screenshot: Umbrel's own screens from umbrelOS 2.0.1 with Buzz Relay 0.3.0 from its App Store, the setup page
 * from its preview (tests/umbrel/local/preview.py) with sample addresses and a sample public ID, and Cloudflare's and
 * Tailscale's own pages from a real setup on 2026-12-01, with the domain, email and profile picture swapped for samples.
 */

export type Mode = "domain" | "funnel" | "private";

export const MODES: { k: Mode; name: string; short: string }[] = [
  { k: "domain", name: "Your own domain", short: "Own domain" },
  { k: "funnel", name: "A free Tailscale address", short: "Free Tailscale address" },
  { k: "private", name: "A private Tailscale network", short: "Private network" },
];

export interface Step {
  /** the part of the walkthrough it belongs to */
  part: "Install" | "Set up" | "Connect" | "After it's live";
  title: string;
  /** one or two sentences: what you do */
  text: string;
  /** a smaller line under it, when there's one more thing to know */
  note?: string;
  /** the screenshot, a file in src/assets/umbrel without .webp */
  img: string;
  alt: string;
  optional?: boolean;
}

const DOMAIN = "<code>buzz.yourteam.com</code>";
const TS_NAME = "<code>buzz.tail1234.ts.net</code>";

const install: Step[] = [
  {
    part: "Install",
    title: "Find Buzz Relay",
    text: "On your Umbrel, open the App Store and search for <b>Buzz</b>. The app is called <b>Buzz Relay</b>.",
    img: "umbrel-search",
    alt: "Umbrel's App Store with a search for buzz, showing Buzz Relay and its Install button.",
  },
  {
    part: "Install",
    title: "Install it",
    text: "Open Buzz Relay and choose <b>Install</b>. Umbrel downloads the app and starts it, which takes a few minutes.",
    img: "umbrel-install",
    alt: "Buzz Relay's page in Umbrel's App Store, with the Install button at the top right.",
  },
  {
    part: "Install",
    title: "Copy the app's password",
    text: "When it's installed, choose <b>Open</b>, and Umbrel shows the app's password. Copy it, then choose <b>Open Buzz Relay</b>.",
    img: "umbrel-password",
    alt: "Umbrel's Open Buzz Relay dialog, with the default password blurred here and a button to copy it.",
  },
  {
    part: "Install",
    title: "Sign in to the setup page",
    text: "Paste the password and choose <b>Sign in</b>. This password keeps the other apps on your Umbrel out of the setup page.",
    note: "To see the password again, right-click Buzz Relay on Umbrel's home screen and choose <b>Settings</b>, then <b>Default credentials</b>.",
    img: "signin",
    alt: "The setup page's sign-in, with a password field, a Sign in button, and where to find the password.",
  },
];

const OPTION: Record<Mode, Step> = {
  domain: {
    part: "Set up",
    title: "Choose your own domain",
    text: "Under <b>How members reach it</b>, choose <b>Your own domain</b> and type your domain. The address starts with <b>buzz</b> unless you change or clear that part.",
    img: "option-domain",
    alt: "The Your own domain option, chosen, with buzz and yourteam.com typed in and What happens next open.",
  },
  funnel: {
    part: "Set up",
    title: "Choose a free Tailscale address",
    text: `Under <b>How members reach it</b>, choose <b>A free Tailscale address</b>. Tailscale gives your Umbrel a name like ${TS_NAME}.`,
    img: "option-funnel",
    alt: "The A free Tailscale address option, chosen, with its note that a community's messages and members don't move to a new address.",
  },
  private: {
    part: "Set up",
    title: "Choose a private Tailscale network",
    text: `Under <b>How members reach it</b>, choose <b>A private Tailscale network</b>. Tailscale gives your Umbrel a name like ${TS_NAME} that only your Tailscale network can reach.`,
    img: "option-private",
    alt: "The A private Tailscale network option, chosen, with what it needs: Tailscale on every member's device.",
  },
};

const setup = (mode: Mode): Step[] => [
  {
    part: "Set up",
    title: "Make yourself the owner",
    text: "In Buzz on your computer, open <b>Settings</b>, then <b>Identity</b>, and copy your public ID, which starts with <code>npub1</code>. Paste it under <b>Owner</b>.",
    note: "The relay records it as the owner when it starts. Your Umbrel never sees your private key.",
    img: "owner",
    alt: "Step 1 of the setup page, Owner, with a sample public ID pasted in.",
  },
  OPTION[mode],
  {
    part: "Set up",
    title: "Create the community",
    text: "Tick the box to confirm that changing the address later starts a new, empty community. Then choose <b>Create the community</b>.",
    img: "create",
    alt: "Step 3 of the setup page, with the box ticked and the Create the community button.",
  },
];

const CONNECT: Record<Mode, Step[]> = {
  domain: [
    {
      part: "Connect",
      title: "Sign in to Cloudflare",
      text: "Choose <b>Sign in to Cloudflare</b>. Cloudflare opens in a new tab, where you sign in or create a free account.",
      note: "The domain has to be on Cloudflare. Buy one there, or add a domain you own to a free Cloudflare account.",
      img: "domain-dns",
      alt: "The Connect step for buzz.yourteam.com, with a progress bar and the Sign in to Cloudflare button.",
    },
    {
      part: "Connect",
      title: "Choose your domain",
      text: "On <b>Authorize Cloudflare Tunnel</b>, Cloudflare lists the domains in your account. Click the one your address is under, <code>yourteam.com</code> in this example.",
      img: "cf-authorize",
      alt: "Cloudflare's Authorize Cloudflare Tunnel page, listing the domain yourteam.com in the account.",
    },
    {
      part: "Connect",
      title: "Authorize the tunnel",
      text: "Choose <b>Authorize</b>. This lets Buzz Relay create its tunnel and add your address to the domain.",
      img: "cf-confirm",
      alt: "Cloudflare's dialog Authorize Tunnel for yourteam.com, with the Authorize button.",
    },
    {
      part: "Connect",
      title: "Go back to the setup page",
      text: "Cloudflare says it installed a certificate for the tunnel. Close the tab and go back to the setup page, which carries on by itself.",
      note: "If Cloudflare saves a file named <code>cert.pem</code> instead, upload it on the setup page under <b>Cloudflare saved a file named cert.pem instead?</b>",
      img: "cf-success",
      alt: "Cloudflare's Success message, saying cloudflared has installed a certificate allowing your origin to create a Tunnel on this zone.",
    },
    {
      part: "Connect",
      title: "Let it set up the tunnel",
      text: "Buzz Relay creates a Cloudflare Tunnel and adds the name to your domain, with no changes to your router. Cloudflare then publishes the name, which takes a few minutes, or longer for a brand-new domain.",
      note: "The app keeps your Cloudflare sign-in only until the name is set up.",
      img: "domain-working",
      alt: "The Connect step while Buzz Relay sets up the tunnel, with the name not yet published.",
    },
    {
      part: "Connect",
      title: "Your community is live",
      text: `The page says when your community is live, at ${DOMAIN} in this example. Members join from anywhere with your invite link.`,
      note: "Right after setup, your own home network can take up to 30 minutes to find the new name. Members on other networks can join right away. You can then delete the sign-in's token in Cloudflare, under <b>My Profile</b>, <b>API Tokens</b>, since the tunnel doesn't need it.",
      img: "domain-live",
      alt: "The live page for your own domain, with the address buzz.yourteam.com and Everything works.",
    },
  ],
  funnel: [
    {
      part: "Connect",
      title: "Sign in to Tailscale",
      text: "Choose <b>Sign in to Tailscale</b>. Only you need a Tailscale account, and a free one is enough. Your members don't need one.",
      img: "funnel-login",
      alt: "The Connect through Tailscale step, with a progress bar and the Sign in to Tailscale button.",
    },
    {
      part: "Connect",
      title: "Log in to Tailscale",
      text: "Tailscale opens in a new tab. Sign in with your email, Google, Microsoft, GitHub, Apple or a passkey, or create an account there.",
      img: "ts-signin",
      alt: "Tailscale's sign-in page, with email, Google, Microsoft, GitHub, Apple and passkey options.",
    },
    {
      part: "Connect",
      title: "Go back to the setup page",
      text: "Tailscale says your device <b>buzz</b> is logged in to your tailnet, your Tailscale network. Close the tab and go back to the setup page.",
      note: "If your Tailscale network requires approving new devices, the setup page asks you to approve <b>buzz</b> in Tailscale's admin console.",
      img: "ts-success",
      alt: "Tailscale's Login successful page, saying the device buzz is logged in to the you@example.com tailnet.",
    },
    {
      part: "Connect",
      title: "Allow Funnel",
      text: "If your Tailscale network hasn't allowed Funnel and HTTPS certificates yet, the setup page asks you to. Choose <b>Allow it in Tailscale</b> and approve it there.",
      note: "Funnel is the Tailscale feature that makes the address reachable from the internet. If you allowed it before, the page skips this step.",
      img: "funnel-consent",
      alt: "The Connect through Tailscale step, asking you to allow Funnel and HTTPS certificates, with the Allow it in Tailscale button.",
    },
    {
      part: "Connect",
      title: "Your community is live",
      text: `The page checks each part and says when your community is live, at an address like ${TS_NAME}. Members join from anywhere with your invite link, without Tailscale.`,
      img: "funnel-live",
      alt: "The live page for a free Tailscale address, with the address buzz.tail1234.ts.net and Everything works.",
    },
  ],
  private: [
    {
      part: "Connect",
      title: "Sign in to Tailscale",
      text: "Choose <b>Sign in to Tailscale</b>. Buzz Relay joins your Tailscale network as a machine named <b>buzz</b>.",
      img: "private-login",
      alt: "The Connect your private network step, with a progress bar and the Sign in to Tailscale button.",
    },
    {
      part: "Connect",
      title: "Log in to Tailscale",
      text: "Tailscale opens in a new tab. Sign in with your email, Google, Microsoft, GitHub, Apple or a passkey, or create an account there.",
      img: "ts-signin",
      alt: "Tailscale's sign-in page, with email, Google, Microsoft, GitHub, Apple and passkey options.",
    },
    {
      part: "Connect",
      title: "Go back to the setup page",
      text: "Tailscale says your device <b>buzz</b> is logged in to your tailnet, your Tailscale network. Close the tab and go back to the setup page.",
      note: "If your Tailscale network requires approving new devices, the setup page asks you to approve <b>buzz</b> in Tailscale's admin console.",
      img: "ts-success",
      alt: "Tailscale's Login successful page, saying the device buzz is logged in to the you@example.com tailnet.",
    },
    {
      part: "Connect",
      title: "Allow HTTPS certificates",
      text: "If your Tailscale network hasn't allowed HTTPS certificates yet, the setup page asks you to. Choose <b>Allow it in Tailscale</b> and approve it there.",
      note: "If you allowed them before, the page skips this step.",
      img: "private-consent",
      alt: "The Connect your private network step, asking you to allow HTTPS certificates, with the Allow it in Tailscale button.",
    },
    {
      part: "Connect",
      title: "Your community is live",
      text: "The page says when your community is live. It also checks that the device you're using reaches Buzz over your Tailscale network.",
      img: "private-live",
      alt: "The live page for a private Tailscale network, with the address buzz.tail1234.ts.net and Everything works.",
    },
  ],
};

const after = (mode: Mode): Step[] => [
  {
    part: "After it's live",
    title: "Join your community",
    text: "Choose <b>Open in Buzz</b>, and Buzz opens <b>Join a community</b> with the address filled in. Choose <b>Continue</b> twice, then <b>Publish profile &amp; open</b>.",
    note: "Join as the identity whose public ID you pasted as the owner. If Buzz doesn't open, click the community button at the bottom left of Buzz, choose Join a community, and paste the address.",
    img: `${mode}-join`,
    alt: "The live page's next steps on Join your community, with Open in Buzz and the setup page's drawing of Buzz's Join a community menu.",
  },
  {
    part: "After it's live",
    title: "Invite people",
    text: "In Buzz, open <b>Settings</b>. Under <b>Community admin</b>, choose <b>Membership</b>, then the <b>Invite</b> tab, and choose <b>Copy link</b>.",
    note:
      (mode === "private" ? "Each member also needs Tailscale on every device and access to your Tailscale network. " : "") +
      "A link works for 3 days with no limit on uses unless you change it. To invite one person, set <b>Max uses</b> to <b>1 use</b> first.",
    img: `${mode}-invite`,
    alt:
      "The live page's next steps on Invite people, with the setup page's drawing of Buzz's Membership settings" +
      (mode === "private" ? " and what each member needs." : "."),
  },
  {
    part: "After it's live",
    title: "Keep it safe",
    text:
      mode === "private"
        ? "Only people you invite, and the agents they bring, can read or post. An agent that runs on someone's own computer may be able to reach anything on it, so give each agent its own machine."
        : "If anyone can join, treat your community as public. Anyone who joins, and any agent they bring, can read every channel that isn't private, so keep private data out.",
    note:
      mode === "private"
        ? "Anyone in a private channel can add people and agents to it, so keep those channels to people you trust."
        : "Agents read channel history, so a stranger can post text meant to trick them. This is called prompt injection. Run agents on a separate computer with nothing private on it.",
    img: `${mode}-safe`,
    alt: "The live page's next steps on Keep your community safe, with a drawing of an agent on its own machine.",
  },
  {
    part: "After it's live",
    title: "Pair your phone",
    text: "Get Buzz from the App Store or Google Play. In Buzz on your computer, open <b>Settings</b>, then <b>Mobile app</b>, and scan the code with your phone.",
    note:
      (mode === "private" ? "The phone needs Tailscale too. " : "") +
      "iPhones get notifications for direct messages and mentions. Android phones don't get them yet.",
    img: `${mode}-phone`,
    alt: "The live page's next steps on Pair your phone, with the setup page's drawing of Buzz's Mobile app settings and a QR code.",
    optional: true,
  },
  mode === "domain"
    ? {
        part: "After it's live",
        title: "Turn on moderation",
        text: "The setup page keeps your community's settings. On your own domain, you can turn on <b>Moderation</b> to review reports and ban members in Buzz on a computer.",
        note: "While Moderation is on, you and the staff you add can open any message stored on your Umbrel by its ID, even in private channels and direct messages. Tell your members.",
        img: "domain-moderation",
        alt: "The setup page's Settings with Moderation open: reports, private messages, bans and its own address, and the Turn on moderation box.",
        optional: true,
      }
    : {
        part: "After it's live",
        title: "Change settings later",
        text: "The setup page keeps your community's settings. You can change the owner, turn phone notifications off or change the address there.",
        note: "Switching between the two Tailscale options keeps the same address and community. Moderation needs your own domain.",
        img: `${mode}-settings`,
        alt: "The setup page's Settings: Owner, Phone notifications, Moderation and Address.",
      },
];

export function stepsFor(mode: Mode): Step[] {
  return [...install, ...setup(mode), ...CONNECT[mode], ...after(mode)];
}
