# Decisions

What was decided for the guide and the skill, and why. Facts behind these are in
[research.md](research.md). Last updated 2026-12-23.

## Caught up with Buzz 1.0.22 and the phone apps' new repository (2026-12-23)

The owner asked whether the site was still up to date, then for these text fixes. The check read the live site,
this repo, relay 0.3.0 and main, block/buzz-app from v1.0.14 to v1.0.22, and block/buzz-mobile's main (`ab1db81`).
Nothing was run in the apps, so "Checked with Buzz 1.0.14" stays.

- **Message search** (block/buzz-app#3900, in 1.0.21). Buzz now picks the service that sorts search results for
  each community, and Builderlab answers only in communities its sign-in server covers, the ones Block hosts. So
  the page is back to one exception, an agent Block hosts. 1.0.21 is from 2026-12-17 and people may still run an
  older version, so the page and security.md also say what 1.0.9 to 1.0.19 can send. security.md adds that search
  uses TypeSafe if you save your own key for it. Voice Jump isn't counted: while you're signed in, it can send
  what you say through Builderlab to be transcribed, which is neither a message nor a file.
- **Phone joins** (block/buzz-mobile#89, 2026-12-17). In builds from `mobile-v1.15.0-rc.24`, a private channel that
  a phone created no longer stops later joins. The red box now leads with what every version does: it creates a
  missing channel, and that person owns it. It names the failure for older phone apps only. Which App Store
  version has the fix isn't known, and that pull request says a test on a real phone was still pending.
- **Three repositories.** The phone apps moved from block/buzz to block/buzz-mobile on 2026-12-04
  (block/buzz#9901). The story's sentence and its picture both say so.
- **Android stays as it was.** The page says notifications don't work there yet. Whether Block has turned them on
  can't be read from its repositories, so that needs a test on a phone.

## Agents working together, and `buzz-acp` from Block's code (2026-12-12)

After a question on X about mentioning someone else's agent, the owner asked for an answer on how
agents work together: why an agent takes requests only from its owner, that the app has no setting
for it, and what an agent run outside the app can change.

- **Its own question, last in Agents.** "How do you get agents to work together?"
  (`agent-together`), where the owner placed it. It says who can start an agent's work and why,
  the two ways that work in the app (a mention in the other agent's thread, and a watch), and
  `BUZZ_ACP_RESPOND_TO` and `BUZZ_ACP_RESPOND_TO_ALLOWLIST` for an agent on your own server. Relay
  workflows stay out (owner's call).
- **Two messages.** From three mockups (two lanes, a table, a channel in Buzz), the owner first
  picked two lanes: people and agents, yours beside someone else's. Seen live, it didn't work for the
  owner, who picked two messages from four new drawings (the check, yours and Maya's, two messages,
  two lists): the same mention from you and from Maya, as a channel shows it. Your agent answers
  yours in its thread, and Maya's gets no reply. It uses no ticks, and the page leaves out the
  mockup's test note (The site never talks about testing, below).
- **Both settings, as the settings file shows them.** Seen live, the owner asked why the page
  explained `BUZZ_ACP_RESPOND_TO` and not `BUZZ_ACP_RESPOND_TO_ALLOWLIST`, which it named only in the
  table and a folded note. From three layouts (both named first, the settings file, two steps) he
  picked the settings file: the two lines as they sit in the file, a numbered note on each, then the
  table. Its example lists Maya and her agent, because listing a person doesn't include their
  agents. Buzz copies keys as npubs, so a note links `npub-to-hex.py`. `BUZZ_ACP_ALLOWED_RESPOND_TO`
  stays out (owner's call): it only limits which values `BUZZ_ACP_RESPOND_TO` may take, and on your
  own server whoever edits the file can change both.
- **The settings table lives in the skill.** agents.md has a new last section, "Get agents to work
  together". The build parses its table (`SkillAgents.modes`), and `AGENTS_SAYS` checks the
  sentences the answer rests on.
- **Sprig is gone, so the agent builds `buzz-acp`.** On 2026-12-10 Block retired Sprig
  (block/buzz#10247) and removed `buzz-acp` from its repository (block/buzz#10347), and the
  `sprig-latest` download the prompt used answers 404. The owner picked building from Block's
  code: the prompt's first step builds `buzz-acp` and `buzz` at commit `7c7039f`, the last one
  that has them, with the Rust version its `rust-toolchain.toml` pins. The rest of the setup is
  unchanged. No commit touched `buzz-acp`'s `acp.rs` between the Sprig build tested on 2026-11-19
  (`729cb10`) and `7c7039f`, so its handshake is the same and the pinned Claude and Codex adapters
  stay.
- **Tested locally on 2026-12-12**, as [remote-agent-test.md](remote-agent-test.md) records: the
  build on arm64 and x86_64 Ubuntu 24.04, and each setting with relay 0.3.0 and a stand-in agent.

## A confidential VM, as a fourth setup (2026-12-09)

A reader asked what their hosting provider can see. A VPS provider can open a console on the server or
copy its disk, and it holds the key to its own disk encryption. So the owner asked for a setup whose host
can't read the data: a confidential VM on Phala Cloud (Intel TDX, dstack). A reader asked, so the rule
against new platforms below doesn't stop it.

- **Tested twice on 2026-12-09.** Block's compose bundle ran unchanged on Phala's `tdx.medium`. The
  first run tested a public server on the test's own HTTP checks. The second ran a public and a private
  server at once, with the add-ons as they are now: `assets/phala.yml`, plus `assets/phala-https.yml`
  or `assets/phala-private.yml`. Pinned images, `check-relay.sh`, invite links from Buzz, posts, files,
  DMs, phone pairing, notifications on a locked iPhone, a restart each, two updates in place and the
  attestation all passed. The skill's steps rebuild both files that ran, byte for byte.
- **Pinned images.** Phala's pre-launch script pulls the images again on every boot, so a tag could
  change what runs without changing the measured file. The add-ons pin every image by digest. The first
  test ran the relay, Postgres and Redis by tag; the second ran them pinned.
- **A private network in a container.** Phala gives no host shell to install Tailscale on, so it runs
  as a container in the file Phala runs, and its auth key is a seventh encrypted secret. Nothing
  listens on Phala's gateway.
- **Phones.** dstack-ingress routes by name, not by path, so a small Caddy inside the VM sends `/pair`
  to the pairing service with Block's own two Caddyfile lines. On a private network, `tailscale serve`
  does the same.
- **The report stays public on both.** Hidden, it can't be tied to the file that runs, by the owner
  either. The file holds no secret, and a Tailscale name is public anyway, through certificate logs.
- **Upgrades without a backup.** Nothing here can copy the data out, so the guide covers upgrades in
  place and says they can't be undone. Backups and restores aren't covered yet.
- **The card.** The owner picked a fourth card in Pick where your relay runs, with Cost a month and
  Tradeoff rows on every card and a list of what the confidential VM gives up, so it doesn't read as the
  obvious pick: about $87 a month against $24, no SSH, logs or backups, and trust in Intel and Phala,
  whose chips aren't built to stop physical access (TEE.fail, 2025). After the second test, phones, the
  private network and upgrades came off that list.

## Buzz 1.0.11 and 1.0.14: the words first, then the window (2026-12-08)

Buzz went from 1.0.5 to 1.0.11 on the stable feed, with 1.0.6, 1.0.9 and 1.0.10 in between. Their release notes
name only a commit and a build, so the check compared block/buzz-app's source at v1.0.5 and v1.0.11 (479 commits),
relay 0.3.0's source and the `buzz` command bundled in the app. The owner approved the text changes first:

- **First screen** (block/buzz-app#4531). Other options is now Join with an invite link, and Create account is I'm
  new to Buzz. Join with an invite link opens the page Other options did, so every later step is the same.
- **Invite links** (#3910, #4120). Membership has a Links tab with Revoke, and Expires after has Never expires.
  Relay 0.3.0 routes only `POST /api/invites`, so the list doesn't load, Revoke fails, and Never expires makes no
  link. The guide says so where it talks about cancelling links, and troubleshooting has a row for each.
- **Starter channel** (#4543). The switch is Starter channel, in Channel settings.
- **Message search** (#3748). Results are reordered through the Decisions API. While someone is signed in to
  Builderlab, Builderlab is the first provider and gets the search words and up to 60 matching messages, private
  channels included. The page's list of what reaches Block names it as a second exception, beside an agent Block
  hosts, and security.md says it under Builderlab.
- **Buzz's rules for agents** (#3814). They are sections now, listed in Settings, Agent setup, Base instructions,
  and some can be turned off or replaced. The skill links the turn contract and says so, and so does the page's
  rules card.
- **Wrong before 1.0.5 too.** Membership can't ban, so the relay-key path says to check Membership, then ban.
  Codex's row reads Install Codex integration or Log in to Codex, not Sign in. Claude's row can first read Install
  Claude integration. Updates install from the Update button, not on any restart. "Connect for an existing
  identity" was never in Buzz.

Buzz 1.0.14 reached the stable feed the same day, and the owner asked for everything fixed within the hour so the
site could go out. The text holds in 1.0.14 with these changes: the Invite tab's first link lasts 30 days instead of
3 (CommunityAdmin.tsx), 1.0.14 has no dock, so Agents is under Plugins at the top of the sidebar and the profile
picture and the community button are at the top right, and an optional ACP agents harness is new. Buzz's rules for
agents were reworded, but the four on the site's card still hold. A sweep of every interface string 1.0.14 dropped
found nothing else the guide named.

The first screen, the private-key page, the Buzz ID card and Membership's tabs were redrawn from 1.0.14's source.
The window around the drawings (1.0.5's dock, its Messages sidebar and its header) wasn't at first: three drawings
share it, and redrawing it without a look at the result risked breaking every frame right before publishing. So the
site went out with "Checked with Buzz 1.0.14. Some drawings still show Buzz 1.0.5's window." under each setup's
heading.

Later the same day the owner approved the redraw. The window now has no dock: the community button and the
profile picture are at the header's right, and the sidebar is 1.0.14's cards with the round New button. Agent setup
gained Environment variables and Base instructions, and an agent's panel gained Auto-compact at. Every frame was
rendered from a local build and checked before the commit, and the line under each setup's heading is back to
"Checked with Buzz 1.0.14."

## Buzz on Umbrel gets its own page (2026-12-01)

Buzz Relay, the package on the `umbrel` branch, is in Umbrel's App Store since
[getumbrel/umbrel-apps#6291](https://github.com/getumbrel/umbrel-apps/pull/6291) merged on 2026-11-30. The owner
asked for a walkthrough on the site: what Buzz is, why self-host it, what Umbrel is, why it's easy there, the three
ways members reach the community side by side with their trade-offs, and a click-through for each, with private data
blurred. It's a page of its own, `/umbrel/`, so it can be linked from Umbrel's listing, the video and posts, and the
guide's own page stays about the skill. Its words follow the setup page Buzz Relay ships (page 1.1.0). The skill
doesn't cover Umbrel: the app's setup page does that work. After a first look, the owner cut what Buzz is, why
self-host it and the answers at the end, kept what Umbrel is and why it's easy there as one short band so the page
gets to the options sooner, and dropped Keep in mind from the option cards. Moderation stays, explained in a
tooltip.

Every picture is a screenshot. Umbrel's screens come from a throwaway umbrelOS 2.0.1 with Buzz Relay 0.3.0 from the
App Store, with the app's password blurred in the page before the screenshot and no shot of the home screen, which
shows the account's name. The setup page's come from its preview with sample addresses (`buzz.yourteam.com`,
`buzz.tail1234.ts.net`) and a random sample public ID. `site/build/umbrel-shots/` takes them again. At the owner's
request, the walkthrough also shows Cloudflare's and Tailscale's own pages (choosing the domain, Authorize, the
success page, Tailscale's sign-in and Login successful), taken in a real setup on the throwaway Umbrel with the
owner signed in, the domain and email swapped for samples before the screenshot and the profile picture covered.
The test tunnel, DNS record, API token and Tailscale machine were deleted afterwards. Tailscale's Allow Funnel page
isn't shown: the owner's tailnet had already allowed Funnel, so Tailscale skipped it. The own-domain steps say that
the owner's home network can take up to 30 minutes to find a new name, an open bug with a fix planned for the setup
page's next version. A hidden section waits for the setup video.

## The public domain moves (2026-11-11)

The owner bought `self-host.buzz` through Vercel and approved connecting it to the existing
`buzz-selfhost` project. It is the production address. Both `www.self-host.buzz` and
`buzz-selfhost.vercel.app` redirect to it with HTTP 308, preserving paths and queries. HTTPS and
the guide, llms.txt, skill archive, key-maker script and Web Analytics script returned 200.
The existing deployment serves the new domain; the reviewed source changes still need approval
to push and deploy. This replaces the earlier Vercel address, not the pending decision about
Block's ownership, name or marks. The owner has not yet received an answer from Block.

## Full-guide overhaul draft (2026-11-11)

The owner requested a complete launch review, better answers to self-hosting questions and a
prominent Security section. The local draft adds that section before setup, separates network
reach from community openness, recommends isolated public-community agents, and distinguishes
personal identity keys from the relay key. It explains official iPhone push through Block's
gateway separately from a custom Apple app/gateway, without promising Android push.

The proposed presentation gives manual setup a visible choice beside the agent route, with the
agent still selected by default. Both read the same commands from the skill. This expands the
older description of the manual route as only a transparency view. It does not replace the skill
with another installer or add support claims for new hosting platforms.

The owner approved concise public versions and coverage limits on 2026-11-11. This explicitly
replaces the October 5 no-test-label decision: the draft shows the review date, stable app,
current relay pin and chart, with a short distinction between source/browser checks and pending
deployment, recovery and real-device evidence. The parser preserves relevant validation notes
beside the affected steps, and links the detailed records. No tested date was advanced. Nothing
in this presentation approval authorizes a pin/chart change, real infrastructure tests, push or
deployment. Those remain separate gates.

## Launch decisions (2026-11-12)

The owner answered the review's open questions one at a time. These are decisions, not yet all
done: the work they call for is listed where it is still owed.

- **Block.** No answer yet on the name, the marks and who hosts the guide. Nothing changes. On
  2026-11-13 the owner chose to publish without waiting, since the live site pointed readers at
  older relay images, and to hold back only A place to ask, the one section that needs Block's
  agreement (below).
- **Nothing about Block's plans.** The Security section's sentence about more advanced security
  features is out, as recorded below.
- **App wording was checked in the running app**, a preview build one day newer than 1.0.0.
  Pairing, Security and Membership are where the guide says. The Buzz ID card's menu was left
  shut, since it holds the private key, and Moderation shows for relay staff only. What was seen
  is in [research.md](research.md).
- **Invite links first.** The people answer and the skill lead with a link that expires after a
  day and is limited to the people expected. Adding by npub follows, from the server's command
  line: Add directly is only in Buzz 1.0.0, and every release since 1.0.1 hides it, not only
  preview builds (corrected 2026-11-18).
- **The relay moves to 0.3.0 before launch.** Done on 2026-11-12, as recorded in the next section:
  the test harness takes the release tag, and the five prepared runs in
  [tests/README.md](../tests/README.md) were run. During the public
  server run the owner does the checks that need hands: pairing a phone (Codes match), a
  notification on a locked phone, and the Staff screen. Servers and costs are approved run by run.
- **Kubernetes pins both images by digest.** Done on 2026-11-12: the relay and the file-store
  image, with the test running the steps' own values block, proved by the Kubernetes run.
- **Upgrades into migration 0086 follow Block's note**, as corrected below.
- **The launch gets a version tag.** Done on 2026-11-13: `v1.0.0` on the commit deployed to
  self-host.buzz that day, after the owner approved publishing.
- **Community** is the page's last section, in the menu as Community, and the hero links to it.
  It sends readers to #self-hosting, a channel in the buzz community that Block hosts
  (`buzz.communities.buzz.xyz`), at the owner's request on 2026-11-24, with the invite the owner
  gave. The owner picked the look from six mockups: a drawing of Buzz 1.0.6 open on the channel,
  with the invite pinned to its corner (Open the invite, Copy invite, and Share, which opens the
  device's share sheet where there is one), then three steps. The opening screen's flapping bees
  buzz around the drawing, behind it, only while it's on screen, and not for reduced motion. The
  earlier section's notes stay: what the invite asks (18 or older, and Buzz's terms), the skill's
  caution that Buzz backs up a Builderlab-signed key to Block once its owner joins a community
  Block hosts, and a GitHub issue for someone who would rather not join. Owed before it goes live:
  the channel itself, and step 2's clicks checked in Buzz once it exists. This replaces A place to
  ask, held back on 2026-11-13, which pointed at Block's feedback community.
- **Agents get their own group in Running your relay.** People asked what to tell an agent, which
  harness to pick, how to keep one answering, how to keep it safe, and how to run one on a server
  without Buzz, including one that showed as a person and never answered. The owner picked the
  placement and the two drawings from mockups: six answers under Agents, the server answer led by
  a drawing of the same bot with its owner's proof and without, and the instructions answer by a
  labelled example. Their steps, commands and tables live in the skill's new
  `references/agents.md`, which the build parses (`SkillAgents` in `site/build/skill.ts`), so the
  page and the skill can't disagree. The server answer says it is not built into Buzz yet. It
  rests on Block's source and a test on a local relay ([remote-agent-test.md](remote-agent-test.md)).
  Two things are new guidance, flagged to the owner: the ownership proof's risk is stated where the
  reader makes one (no expiry, no revoking, not tied to one community; ban the key if it leaks),
  and a helper meant to answer everyone is set up without a proof, as a member whose profile
  carries Buzz's agent flag. The old line "for a bot that's always on, run it on a server with a
  key of its own, added as a member" is gone: that setup is the one that shows as a person.
- **What an agent on your own server needs comes first, and every answer has a short link
  (2026-11-17).** The owner asked for everything required to be front and center, naming
  `"is_agent": true`. The server answer now opens with six needs, from `agents.md`. The source
  says the proof tag on the profile is the agent mark: Buzz on desktop and phones and Block's
  harness read it. `"is_agent": true` is read only by Buzz on desktop, and Buzz never sets it, so
  the page names it as optional next to the proof and as the only mark for a helper with no proof.
  Every answer opens from `#<id>` (`#agents`, which a post links to, and `#agent-remote`), and
  each part of a long answer from `#<id>-<part>` (`#agent-remote-needs`). An answer that depends
  on the setup adds it (`#add&path=vps&reach=private`). `relay-key`, an id the setup steps already
  use, keeps the long form. Link buttons on answers and their parts are faint until hovered.
- **Security says what the Umbrel setup page says, nothing ticks, and two lists got shorter
  (2026-11-18).** The owner liked the Umbrel page's safety step and asked the guide to match it:
  the section's intro, the two titles ("Give each agent its own machine", "Treat an open community
  as public") and their text are now the Umbrel page's, and `security.md` says the two facts it
  added (a member's agents get in through that member; an open channel's whole history and member
  list are readable), which `SECURITY_SAYS` checks. He doesn't like check marks, so none are left:
  the Recommended box has no tick, the roles table says Yes and No, the leaving list is numbered,
  Before the team arrives and the setup steps no longer tick, and Get ready uses plain dots.
  Drawings of Buzz's own screens keep the ticks Buzz itself shows. From live options he picked
  groups that fold in Running your relay (all folded but the open answer's, several can be open)
  and a minimal Get ready: one line per item, a warning beside its item, every other detail in
  one fold, and the key left out of the list since the skill makes it. He kept Follow the steps
  yourself: it is the skill's own commands, so it adds nothing to maintain.
- **The Agents answers read as tips (2026-11-18).** The owner wants them to be best practices,
  not a test log, so the page drops what was or wasn't tested there (the "Not tested here" chip,
  "We tested these steps", "We have not tested buzz-acp", and two phrases from agents.md, through
  `CURRENT` in `site/build/skill.ts`). `agents.md` keeps its test notes for agents, and
  `docs/remote-agent-test.md` keeps the record.
- **Checked against Buzz 1.0.5, and what a community's first week added (2026-11-18).** Two
  source checks compared every claim with Buzz 1.0.5 (the release most people run), the phone app
  (mobile-v1.1.0-rc.3), relay 0.3.0 and main. Corrected: no release since 1.0.1 has Add directly,
  so the guide sends npubs to the server and draws Membership's Members and Invite tabs; opening
  the Invite tab makes a link, and each change makes another; without the moderation console the
  owner or an admin still moderates with the `buzz` command line; phones tag everyone in a direct
  message, and show a key as an agent once it publishes an agent profile (`buzz channels
  set-add-policy`); relay 0.3.0 can already limit files to their channels, with the setting off;
  `buzz-acp` has four `--respond-to` choices; Block publishes a rolling `sprig-latest` build; the
  phone notes link to the pin and record the 2026-11-12 notification test. From a self-hosted
  community's first week on Buzz, the owner chose five additions: phones need open channels named
  `general` and `welcome-everyone` (the iPhone app creates any that's missing, and the join fails
  if it can't); one agent per audience; approving each agent with `BUZZ_ALLOW_NIP_OA_AUTH=false`;
  anyone in a private channel can add people to it; and a newcomer's test before launch. "How
  should we run agents?" now starts from who the agent works for (you, your team, the public
  in an open community), the owner's pick of three options, and its click-through of creating an agent moved
  to "What should we tell an agent?". App bugs, feature requests and that community's own setup
  stay out. Not yet released: on main, an agent with a known owner stops posting in most direct
  messages (block/buzz#9371), so the direct-message lines need another look when the pin moves.
- **What a self-hosting community asked for, added (2026-11-20).** From a call with a team that
  self-hosts, the owner picked these from live mockups. "Can we require two-factor sign-in?": not
  in Buzz, since the relay checks no second factor and the apps send company sign-in only to
  Block-hosted addresses; a private network whose login asks for one is the answer for a team, and
  an open community keeps sensitive things out. "Can someone use a different identity in each
  community?": no, Buzz on desktop holds one key for every community. The owner ruled out
  signing out to switch as an answer, since removing the key takes every community off that
  computer; a second user account or another device keeps an identity apart. "How should we welcome
  new members?": `welcome-everyone` view-only, `general` open, and an agent for a personal welcome,
  since workflows have no trigger for someone joining. Two notes: no admins keeps invitations to
  the owner, and agents that get in through their owner don't appear in Membership. The agent
  walkthrough's chat frames became a chat window that fills the frame, the owner's pick over a
  bigger terminal. An untested lead stays out: the phone app keeps a key with each community it
  adds, so phones may allow an identity per community.

## The relay moves to 0.3.0 (2026-11-12)

Every setup now installs and upgrades to Block's relay release 0.3.0. This replaces "One relay
image, by digest" in The launch review, which named `sha-744f394`. What ran, and what it found, is
in [research.md](research.md).

- **The pin is three lines in SKILL.md.** `tested-image: 0.3.0`, `tested-digest` and a new
  `tested-commit`, the block/buzz commit the release was built from. A release's name does not say
  its commit the way an `sha-` tag does, and the Compose bundle is checked out at that commit, so
  the skill records it and checks it against the label the image carries.
- **A pin move is one edit.** SKILL.md's metadata, with the old tag added to `OLD_DEFAULT_TAGS` in
  `site/src/lib/values.ts`. The smoke scripts read their default from SKILL.md and hold no tag.
- **Any other image names its own commit.** Before an upgrade the skill reads the running image's
  commit from its label, and before a restore the backup's. This works for `sha-` tags and
  releases alike, so the steps have one rule and no table of releases to keep.
- **Kubernetes stays on chart 0.1.10**, with the relay pinned through `image.digest` and the file
  store at the digest `ghcr.io/block/buzz-minio:latest` named on 2026-11-12. Chart 0.1.11, which
  moves the file store to Silo with digests of its own, waits for a review of its backup steps and
  a run.
- **The tests turn notifications on**, as compose.md step 8 does. They had not.
- **The upgrade guidance for migration 0086 is unchanged.** Small databases let the relay run it,
  and large or busy ones do Block's prebuild first. Only its framing moved: 0086 now comes with
  the recommended image, where before it came with a newer one.
- **`tested` is 2026-11-12.** All five suites ran on the pin that day, the private and Kubernetes
  ones among them, which the launch review's decision of 2026-11-06 was waiting for.

- **Kubernetes says one node.** The quickstart hung on a restart with two nodes, and Block's chart
  calls it single-node. The owner decided the same day that kubernetes.md says so: step 1 checks
  for one node, says what happens with more, and names Block's setting for more nodes,
  `persistence.git.enabled: false`, as not tested here.

- **One line of site copy.** `site/src/scenes/faq.ts` said the image this guide installs is older
  than the one that can limit files to their channels. With 0.3.0 that is no longer true: fixed
  on 2026-11-18, in `security.md` too.

## Security redrawn, and what an independent review corrected (2026-11-11, draft)

A second review, by a different agent, read the overhaul draft below against upstream source and
current documentation. The owner's verdict on the first Security section: too long, too much
text, documentation pasted into large cards. These are local proposals until the owner approves
them; facts and sources are in [research.md](research.md).

- **Security is two practices for a community anyone can join, after the setup.** The heading is
  Security. Its opening says who it is for and that these are today's best practices, in a level
  voice: a fact, then the practice. Each practice has one still drawing and a few lines. "Give your
  agent its own machine" sets your computer apart from the community, drawn as a Buzz window, and
  the machine the agent runs on. "Keep private context out of open communities" is two lists: what
  is fine to share flows into the open community, and what to keep out is struck through and stops
  short. Nothing is operated. The section is about 800 pixels tall on a desktop, from about 3,100,
  and about 1,630 on a phone, from 5,900. On a phone the first drawing is redrawn with the window
  at full width, so its words stay readable.
- **Three versions were rejected on the way, the same day.** One screen per decision with a drawing
  to operate was too much scrolling with too much going on. One panel with three tabs and labelled
  boxes was too simple, and its long notes were too much to fold under it. The owner then cut the
  scope: what an agent can touch and what goes in an open community are the section, and who can
  get in and who holds the keys are not. He picked both drawings from mockups, which stay outside
  this repository.
- **The rest of security is linked, not shown.** A row under the drawings opens the answers in
  Running your relay (moderation, keys, a lost device, a leaked key, someone leaving, server
  access) and links to `references/security.md` in full. Two cautions the folded notes carried
  now sit in the answers they belong to: never put a private key in a chat, an agent prompt, an
  issue or a screenshot (identity), and install only plugins you trust, with the experimental
  protection feature named as not a sandbox (agents). A public address serving members only is
  already on every card in Where to run.
- **The section says nothing about what Block is building.** A draft said the Buzz team is working
  on more advanced security features, with a link to Block's public draft design for agents. It
  spoke for Block's plans, and the owner took it out of the page and the reference.
- **One source for the long version.** `references/security.md` and `references/mobile.md` stay
  the text agents read. The page folds mobile.md's sections by name, and the build fails when one
  is renamed or moved (`site/build/skill.ts`, `SECTIONS`). The Security section is written in its
  own words, so the build also fails when security.md stops saying a sentence the section rests on
  (`SECURITY_SAYS`).
- **The steps collapse as one.** With Security after the setup, the step-by-step commands sit
  between the reader and the rest of the page, and they run to about 9,500 pixels on a desktop for
  Kubernetes. They are one fold now. While they are open, a small "Collapse steps" pill floats at
  the foot of the screen and comes to rest after the last step. Collapsed, the page comes back to
  one line, "Show the 9 steps", the box of values steps aside with the steps, and Security is the
  next thing on screen. Asking for the steps again, or following a link to one, opens them
  (`site/src/scenes/setup.ts`). The owner tried five looks on a scrolling copy of the page and
  picked the pill. He asked for no count of steps done on it, so the count shows only on the
  collapsed line, once a step is ticked, and the thin progress bar above the steps is gone.
- **The version note is one line under the setup's heading**, not a paragraph in Security: the
  review date, the app, the relay image and, on Kubernetes, the chart, with a link to what the
  tests cover (`site/src/scenes/checked.ts`). The image and the chart are read from the skill.
- **Setup's two routes are one switch**, with one line under it for the route picked. The caution
  that the skill is instructions, not a sandbox, sits in that line.
- **Running your relay opens with five things to have true before the team arrives**, each a link
  to its answer, and with "How should we add people?" again, not the phones answer.
- **Phones are drawn by who runs each part**: your relay, Block's gateway, Apple's push service
  and the phone, with the wake-up going out and the message coming back from your relay.
- **Upgrades into migration 0086 follow Block's own note**: a small database lets the relay run it
  and restarts on a timeout; only a large or busy one needs the prebuild. The first overhaul made
  every existing database stop for the large-deployment procedure.
- **Wording that changed for accuracy**: Buzz starts every local agent with no sandbox and no
  approval prompts (not "can"); an agent takes requests from its owner and reads everyone's text;
  Builderlab can decrypt the key copy it holds; pairing is under Settings, Mobile app, and ends
  with Codes match as the app words it; Buzz can't cancel one invite link, and a ban cancels all
  of a person's links; push through Block's gateway is Block's documented path for the bundle,
  with no promised level of service.

Not changed: the relay pin, the chart, the tested date, the hero's four reasons, the setups, the
name and the marks.

## What the site is

The guide is for people and teams who want their own Buzz relay instead of Block's hosting. It's
agent first: most readers will hand the skill to their coding agent. The step-by-step view stays,
as the transparency view of the same commands, rendered from the skill so the two can't drift.

## Railway is out (2026-11-02)

On 2026-10-21 Railway disclosed that someone had reached the systems holding its customers'
environment variables, and had decrypted some of them
([BleepingComputer](https://www.bleepingcomputer.com/news/security/railway-warns-devs-to-rotate-secrets-after-potential-breach/)).
On Railway, the relay key and every password live in those variables. The owner removed Railway
from the guide and the skill: its setup, its operations, its troubleshooting rows and the
picker's "Managed platform" answer. The test records keep its runs as history.

## The launch review (2026-11-06)

A review read the site as a CTO and as an open-source community would, before launch. The owner
decided:

- **Ownership.** The site is offered to the Buzz team to host as theirs. Until Block answers,
  nothing changes its name, its marks or who it says made it.
- **One relay image, by digest.** Every setup installs and upgrades to `sha-744f394`
  (`sha256:b67a32b7b2a274cdbd9a685fe996657fa544a3e981284ab3a8c660a128f36a3d`, block/buzz
  744f3946f, after the #8802 fix). SKILL.md's `tested-image` and `tested-digest` hold it, the
  skill checks the pulled image's digest, and the site reads both. A move is an edit in SKILL.md
  and the smoke scripts, with the old tag added to `OLD_DEFAULT_TAGS` in `site/src/lib/values.ts`.
  The newest image runs only when the user asks: images from 2026-10-30 to 2026-11-05 crash-looped
  on upgrade (#8802). Upgrades past migration 0083 first rename public channels that share a name.
  This replaces "The tested image moves to sha-e8781ca". `tested` stays 2026-10-23 until the
  private and Kubernetes suites run on the pin.
- **Keys.** Buzz 1.0's first screen makes a key only with a Builderlab account, which is Block's.
  [nak](https://github.com/fiatjaf/nak), the open-source Nostr command-line tool, makes one on the
  person's computer instead, in `~/buzz-identity.key` (Buzz's Browse button lists `.key` and `.txt`
  files, not `.nsec`). The guide had its own script for this, `new-identity.py`, until the owner's
  call of 2026-11-23 to recommend established open-source software instead. Tested with nak v0.22.3:
  `(set -C; umask 077; nak key generate | nak encode nsec > ~/buzz-identity.key) && nak key public <
  ~/buzz-identity.key | nak encode npub` prints only the npub, leaves the nsec in a mode 600 file,
  refuses to overwrite one, and its npub matched an independent derivation. People join with Other options, the address, Use an existing key and
  the dropped file. Then they copy the key from Settings, Identity, Copy private key into a password
  manager and delete the file, so nobody opens it by hand. Builderlab stays the other way, with
  what Block can keep said plainly.
- **Moderation.** On public Compose setups the skill offers Buzz's Moderation console, at an
  `admin.` name. Elsewhere the owner or an admin uses the `buzz` command line that comes with Buzz
  1.0. "How do we moderate?" says to ban rather than only remove.
- **Limits.** "What it can't do yet" sat above Where to run, as seven one-line cards. The owner
  removed it the same day; the FAQ answers still say what each limit means for a team.
- **Hero and push.** The four reasons stay, reworded to what holds: the relay keeps running without
  Block, and messages and files are stored on your own server. Push text says Block's gateway sees
  the relay's public key, the server's IP address and when it wakes which phone. "What still
  depends on Block?" lists the apps, push and Builderlab. This replaces the 2026-10-26 wording in
  Copy and style.
- **The quiz.** Three questions: what it's for, where it runs and how people connect (over the
  internet, or only through a VPN). The result is a local test, one of the six server setups, or
  "Not covered here" with the closest VPS. Each result says what the setup needs, what you give up
  and a monthly cost. The skill's first questions are the same three. On 2026-11-23 the owner cut
  "Who will look after it?" and its "Find an owner first" result: the guide is for the technical
  person who will run it. The buzz.xyz catch (#6803) moved to the first question's hint.
- **Files.** The site and the skill say plainly that any member with a file's link can open it
  (#8444), and that the relay's log names who read what.
- **Drawings.** Redrawn from block/buzz-app v0.7.0-preview.248.1: the left dock (#2626), the
  account-first first run (#2579) and Codes match (#1597).
- **Reruns.** Before launch, the private and Kubernetes suites run on the pin.

## The setups, and how to present them

The setups follow the ways Block ships Buzz: the Compose bundle (`deploy/compose`) and the Helm
chart (`deploy/charts/buzz`). Block's third, a Railway template, was dropped on 2026-11-02 (see
"Railway is out"). Block publishes nothing else; the "Hostinger Docker template" people mention is
Hostinger's own.

- **A VPS** is the default. Name the clouds people think in (AWS, Google Cloud, DigitalOcean,
  Hetzner) and the catches: x86 is the tested platform, which rules out ARM servers like AWS
  Graviton. Bundles from before 2026-10-07 need it (their MinIO image is amd64-only); Silo also
  runs on ARM, untested. Ports 80 and 443 open; a fixed IP.
- **Your own hardware** keeps everything at home. Steer it to Tailscale: reaching a home server
  publicly needs router port forwarding, which isn't tested and which CGNAT can block.
- **Kubernetes** is a different install, so it stays, but as "Already run Kubernetes?", not an
  equal to a VPS: a team without a cluster should never pick it.
- **A local test** on the reader's machine, for trying Buzz out.
- No new platforms (Render, Fly.io, Coolify) until a tester asks: each is more to test and keep up.
- **Umbrel** has its own page, `/umbrel/`, since Buzz Relay is in Umbrel's App Store (2026-12-01, above). It
  isn't a setup in the skill: Umbrel's App Store installs the app, and its setup page does the rest. The package and
  its tests stay on the `umbrel` branch
  ([status](https://github.com/Beige-Coffee/buzz-selfhost/blob/umbrel/docs/umbrel.md)).

## Public or private

A public relay is reachable from anywhere, but only added members can read or post, and files
need a member's signature. A private relay on Tailscale has no public address at all: two locks,
Tailscale for who reaches the server and Buzz for who's in the community. The cost: every device,
phones included, runs Tailscale (a paid seat per user past the free plan), an iPhone runs one VPN
at a time, the `ts.net` name is permanent (block/buzz#4952), and webhooks to tailnet addresses are
refused (block/buzz#6500). For a team that mostly uses phones, recommend public.

## Phones

- **Pairing works.** A member joins from Buzz, opens Settings, Pair mobile (Buzz 0.X: Settings,
  Mobile), and scans the QR code with the Buzz app. Block's bundles don't start the pairing service (block/buzz#7721), so the
  skill adds it. Tested with an iPhone on a VPS (public and private) and Kubernetes; not
  yet on Kubernetes on a private network.
- **Push notifications work** since the App Store app 0.25 (2026-10-21): with
  `BUZZ_PUSH_ENABLED=true`, the relay wakes the phone through Block's gateway, `push.buzz.xyz`
  (see "Phone notifications on by default"). Android has no push at all yet (block/buzz#6092).
- block/buzz#4198 stops only bare private addresses like `ws://10.0.0.1`. Tailscale names pass.

## Two desktop apps (2026-10-23)

The guide and the skill describe Buzz 1.0 (block/buzz-app). Buzz 0.X comes up only where it
differs: Intel Macs, which Buzz 1.0 doesn't support; its screens (npub on the Join screen,
Settings, Invites, Settings, Mobile); and the CORS entries it needs. Pairing is now Settings, Pair
mobile, then Add community on the phone. The prompts say where the npub comes from (Settings,
Identity), and Get ready tells people to save their private key, since Buzz 1.0 doesn't back it
up.

Since 2026-10-26 the site's own copy launches with Buzz 1.0 and names only "Buzz" and "the Buzz
app": no Buzz 0.X (the Intel Mac note is gone from Get ready), no older phone apps, and no MinIO
history in How it works. How it works shows both repositories: the relay in block/buzz, the app in
block/buzz-app. The skill still covers 0.X, older phone apps and bundles from before Silo, for
agents on older setups; `site/build/skill.ts` (`CURRENT`) takes those notes out of the skill text the
site shows, and the build fails if one gets through.

## Operations: the right tool for each task (2026-10-25)

Before the site goes to the Buzz team, it gets more minimal, and less agent-first where an agent
isn't needed. Adding people is a click-through of Buzz 1.0's own screens (Settings, Community
admin, Membership, "Add or invite people", the new member's Join screen, the row menu): the owner
and admins do it in the app, with nothing to run on the server. Backing up shows the commands
first, from operations.md, with the skill's notes folded, and on a VPS a line about the provider's
automatic backups; restoring shows the whole procedure, since what to run first depends on where
you restore; both are commands you run. Upgrading stays a prompt for your agent, with its commands
folded: it has the most steps and the most ways to get one wrong. "Run your relay well" is gone:
the skill already does most of it, and the two habits only a person can keep (an encrypted copy
off the server, the relay key where two people can open it) moved into the backup notes.
Later the same day, after the owner's screenshots of Buzz 1.0: adding people became four flows,
add someone, invite with a link, change a role and remove someone, each starting from a looping
click on the profile menu, drawn from those screenshots and the app's source, with Buzz's own
Tabler icons. Backing up and restoring are numbered steps whose commands are the skill's own
blocks; the skill's restore puts its stop-and-clear commands in a block of their own for that.

## Access and keys (2026-10-27)

A section after Operations for the questions a team asks before trusting Buzz with people and keys:
identity and keys, people and roles, agents, and the server. It's a how-to FAQ, not an explainer: each
answer leads with what we recommend, then the steps in Buzz's own words, with a picture only where
one helps (who can do what, a lost device, the invite link's settings, the leaving checklist, where
the relay key lives). Two explainer versions, a scrolling story and a click-through, were tried and
dropped: people setting this up want what to do. Sources for every fact:
[access-and-keys.md](access-and-keys.md).

Since 2026-10-27 every answer shows its how: a click-through of Buzz's own screens where it happens
in Buzz (identity, a lost device, roles, adding and removing people, agents), reusing the people
click-through from Operations, and a drawing where it happens on the server. The click-throughs
assume Buzz is installed; how to get it changes too often to draw.

## Running your relay: one FAQ (2026-10-27)

Operations and Access and keys merged into one section, "Running your relay" (still `#operations`,
"Operations" in the menu): two sections answered overlapping questions, and the tabs of one sat
next to the questions of the other. The Running on box stays on top; fifteen questions in four
groups, People, Identity and keys, Data and Server, each group a card of its own so they read
apart. Each answer leads with what we recommend. Backing up, restoring and upgrading keep their
setup-specific steps and commands (`site/src/scenes/operations.ts`); the rest are the access
answers (`site/src/scenes/faq.ts`). Our cadences: back up at least weekly and before every
upgrade, upgrade about once a month, since new app features can need a recent relay.

On 2026-11-23 the owner cut "Before the team arrives" and the Running on box: only 7 of the 29
answers changed with the setup. Backing up, restoring and upgrading now open with a "For" menu of
the seven setups, which also changes the guide's setup. Roles, moderation, adding people and
phones say what differs in a sentence, so they hold for every setup.

Also 2026-11-23, from four mockups (`site/mockups/rec.html`), the owner picked B: each answer's
recommendation is a dark ink card with a chartreuse "Recommended" label, and a labeled rule,
"How to do it" or "Details" (`HOW_TO` in faq.ts), marks where the details start.

Also 2026-11-23: a recommendation that depends on the kind of community splits into labeled rows,
"Private team" and "Open community" (the owner kept these two; an invite-only community meant to
grow, like a project's public one, counts as open). Agents running split into "On a computer" and
"On a server". Answers that state facts for everyone stay one line. `rec(lead, cases)` in faq.ts.

Also 2026-11-23: two or more notes in a row fold under a "Good to know" dropdown with their count
(a drawing between two runs folds in with them); a single note stays out, since it's often the
step itself (`foldNotes` in faq.ts). Drawings and click-throughs never fold (owner's call, later
the same day): they stay visible next to the words about them. A drawing's own explanation sits
with it in a titled part (the starter channels, approving each agent) rather than in a fold.
Pairing a phone is its own answer, "How do you pair a phone?", with a click-through of the
desktop's Pair mobile page and the phone's screens; the phones answer links to it.

Drawings of Buzz's screens match the real app (owner's call, 2026-11-23, after guessed phone
screens): the desktop ones were redrawn from captures of Buzz 1.0.5 (the window and sidebar,
Membership with its menu and dialogs, Identity, Security, Pair mobile, the Agents page), and the
phone ones from the owner's iPhone screenshots, with placeholder names. Pairing shows two paths:
a community on its own server joins once the codes match; one Block hosts goes through Builderlab's
sign-in and a key backup it can decrypt. Its click-through has a switch for the computer's screens
or the phone's, then a pick of a self-hosted or a Builderlab community (owner's ask), so each
device's steps read on their own. The screens after the phone scans (the six digits, Phone
paired, the phone's camera and code screens) appear only during a live pairing and weren't
captured, so the site says that step in words and draws no screen for it (owner's call). The Invite
tab (its menus included), Create agent and the New agent menu were captured later the same day. Not
yet checked against the app: Mobile app for a Builderlab account (Buzz's source shows "Get Buzz on
your phone" there instead of a QR code), first run and agent chats.
How do you moderate? has a click-through of Buzz 1.0.5's Moderation screens
(Read reports, Ban someone, Add a moderator), drawn from captures made after the owner let the class
relay turn on its admin API (BUZZ_ADMIN_HOST, the skill's own moderation console steps). `site/mockups/frames.html` shows every
click-through step at once, for comparing with screenshots.

Also 2026-11-23, from the owner's review of the Agents answers: an answer whose right choice depends
on the community says so in its recommendation. How should you run agents? has Private team and Open
community cases, and its drawing shows, for each kind of community, an agent for you and one other
people can ask: where it runs, what it can reach and how it gets in. Which harness and model should
you pick? starts from the account you already have. The skill's harness table says what each harness
needs and where it signs in, drawn from Buzz 1.0.5's Agent setup and its Claude and Goose dialogs.
"Which account to use" covers a personal plan being one person's (Anthropic's and OpenAI's terms),
usage limits, training on data, and a local model through Goose. What should you tell an agent?
shows where instructions go: Agents, then the agent's Identity tab with Instructions called out,
both drawn from captures. The last-day checklist names the shared vault as the team's password
manager vault that holds the server's `.env`. Pairing, a separate identity, single sign-on, who can
read messages and what depends on Block gained cases too.

Also 2026-11-23, from the owner's review of which answers are grounded: answers that came from
brainstorming rather than from teams' questions or known practice were cut: "What hardware and
hosting do you need?", "What should you monitor and maintain?" and "Where should you keep the relay
key?" (the relay key's facts, in `.env` and in every backup, moved into the backup answer, and the
backup steps no longer advise a two-maintainer password manager). "Which harness and model should you
pick?" became "What are your choices for a harness?": the four built in, adding one with a plugin
(Buzz's Add a plugin, captured) with Maple's plugin as the example, then which account to use. "How
do you keep an agent answering?" became "always online". Backup, restore and upgrade lead with an
overview and a prompt for your agent, and fold the step-by-step commands under "Do it yourself".
"Who should have access to the server?" leads with server access being data access, says the
two-factor badges mean the hosting provider's account, and lists the practices for that access.
"What if a key leaks?" has a click-through of banning the key in Buzz's Moderation screens.

Also 2026-11-23, from research in Buzz's source: "Can someone use a different identity in each
community?" draws how Buzz desktop holds its key (one item in the system keychain per computer
account, service `xyz.block.buzz.desktop.identity`, which every release and preview build shares, read
at launch and used in every community, each with its own profile). "Can you move the community to a
different domain?" replaces "Can you move or retire the community?": relay 0.3.0 maps each host to a
community and makes a new, empty one for a new `RELAY_URL` host (migrations/0001, store/community.rs,
router.rs), and second addresses are only requested (block/buzz#4952), so the answer says to keep the
domain and move servers with a restore.

Also 2026-11-23, the owner's ask after Maple's card: six plain drawings took its style. The harness
cards carry Buzz's own harness icons (block/buzz-app src/bundled/<harness>/icon.png, Apache-2.0);
"Which account to use" is four colored tiles; keeping an agent safe is risk cards (red for the
biggest risks, amber to keep in mind, green to do); "What still depends on Block?" is service cards
under a banner that none of them receives your messages or files; roles have role chips and check
marks; the backup drawing has an icon for each thing it holds. The phones answer says plainly that
Block never sees your messages, with what its gateway sees and never sees side by side.

Also 2026-11-23, the owner's review: "Can someone use a different identity in each community?" says
plainly that Buzz allows one identity per computer, and offers no workarounds such as a second
computer account or another device. Its drawing shows that one identity and the same npub in two
communities. "How do you run an agent on your own server?" opens with a sentence instead of a status
pill: the Buzz app has no simple way to launch an agent on a server you host, so you set it up
yourself, and the agent needs Sprig and an ownership proof. The leak and move drawings are path
cards: a situation, then its steps in order, with a check for how a move ends well and red dots for
what a new domain costs.

Also 2026-11-23, from three mockups, the owner picked titles first for keeping an agent safe: each
risk is a row with its icon and level, and opens to its explanation; the first starts open. Search
opens every fold that holds its first match, these rows included.

Also 2026-11-23, a phone pass over every section and answer (owner's ask, after the copy button
covered a command on an iPhone): a code block's copy button sits in its own column beside the code,
and a command wider than its box scrolls with a fade at its edge. The header and the menu are solid
white on phones, because text showed through them. At 900px and narrower, each answer opens under
its question, because a tablet's side list squeezed the questions. The relay key's note stays inside
its card on a 320px screen, which had made the whole page scroll sideways. Smaller fixes: the relay
key card, the setup switch, the three steps of running your own agent, and the drawings for who can
read messages, one identity and General access.

Also 2026-11-23: Running your relay has a search over the questions (owner's ask). It searches each
answer's text for the current setup, its folds and every click-through step, ranks title matches
first, and shows a snippet per result; opening one marks the matches and opens a fold that holds the
first. Other words people type map to the site's words (`ALSO` in faq.ts: kick, 2fa, vpn, sso…).
Short words match whole words only. "/" focuses it. No service: it runs in the page.

No "we" (2026-11-23, the owner's rule): the site doesn't speak as "we", and its questions ask
"How should you…" instead of "How should we…". The section's line reads "Recommended setups for
people, keys, data and the server, and how to set them up." Prompts the reader pastes to an agent
say "my", as they already did for "my server".

## Phone notifications on by default (2026-10-23)

A newcomer review named "no push notifications" as the likeliest reason a team would stay on Slack.
The owner tested it the same day: with `BUZZ_PUSH_ENABLED=true` (Block's bundle has carried the
gateway's address, `push.buzz.xyz`, since 2026-09-15) and the App Store app 0.25, a locked iPhone
showed a direct message and a mention from another member, with their text. So the skill turns
notifications on in every setup. They pass through Block's gateway and Apple, which carry only a
fixed "reconnect" signal, never a message (Buzz's push spec requires this); the agent tells the
user so, and that `BUZZ_PUSH_ENABLED=false` turns them off. Tested on a public VPS only; Block
calls push experimental, and block/buzz#5206 is still open.

## The drawings are Buzz 1.0's (2026-10-23)

How it works, the Join screen and the relay key explainer's window draw Buzz 1.0 in light mode,
from the owner's screenshots and block/buzz-app's tokens: a gray track with a white pill for the
open tab, the open channel in solid Citrus (`#beda36`), gray bubbles under each name, round
avatars for people and square ones for agents. The explainer's phone stays as it was: the phone
app didn't change.

## The local test moves to https://localhost (2026-10-23)

Buzz 1.0 refuses `ws://`, so `local` mode now runs the bundle's own Caddy overlay at
`https://localhost`, with a certificate from Caddy's local authority that the user trusts once,
with their password; the agent never runs that command. Chosen over mkcert (nothing more to
install) and over `tailscale serve` on the laptop (needs a tailnet, and the name is permanent).
The authority's key stays in Caddy's volume on that machine; the skill gives the commands to
remove the test and the trust. Phones can't pair with it, since pairing trusts only public
authorities. The old plain test (`ws://127.0.0.1:3000`, Buzz 0.X only) and its script are gone.

## The tested image moves to sha-e8781ca (2026-10-23)

Buzz 1.0's New chat needs channel labels, in images from 2026-10-15. The site's `DEFAULT_TAG`
follows `tested-image`, and a reader still on an older default gets the new one. Replaced on
2026-11-06 by the pin in The launch review.

## The launch review (2026-11-24)

Before launch, six reviewers checked about 700 of the site's and the skill's claims against Buzz's
source (relay 0.3.0, Buzz 1.0.5 and 1.0.6), the skill and the test logs. The owner chose to fix
everything they found. The main changes:

- Setup's step-by-step view captions each command with the sentence that leads into it, so a
  condition such as "In server and private modes" stays next to its command. Each card shows the
  skill's own step number, and the check step shows only the line for the reader's setup.
- Your agents count as you. Buzz takes requests from any agent that carries your ownership proof,
  so an agent that follows a prompt injection can direct your other agents. The agent answers say
  so, and the hosted card says Block keeps a Builderlab agent's key and your proof.
- A leaked relay key also makes invite links the relay accepts, since relay 0.3.0 still takes the
  older invite format, signed with a key derived from the relay key. The relay-key drawing and the
  leak answer say so.
- An admin's invite links keep working after the admin leaves or becomes a member again. On relay
  0.3.0, only a ban of the admin cancels them.
- The lost-device steps start with a ban, because a live invite link can let a removed key back in.
  They also remove the device from the tailnet.
- Moving to a new server stops the old relay and moves the domain before the restore, as the skill
  does. Upgrades no longer turn phone notifications back on without asking.
- The Kubernetes setup needs a cluster with one x86 node, since a restart hung on two.
- Smaller fixes: the Moderation click-through's fields, starter channels (Buzz creates general),
  what Block's push gateway sees, the audit log's limits, the sshd drop-in, Tailscale's second
  factor, the nak steps on Windows, the meta description and llms.txt.
- On phones, the setup menu and the local test's agent rows no longer push the page sideways at
  320px.
- "Can you require approval before an agent joins?" shows what members see, drawn from a capture in
  Buzz 1.0.6 on a local relay with `BUZZ_ALLOW_NIP_OA_AUTH=false`: the agent's turn ends in
  "Couldn't finish", and opening it shows the relay's reason. The site had said Buzz doesn't say why.
- The page drops the skill's "(not tested)" notes and says each "In testing" note as what happens
  (`CURRENT` in `site/build/skill.ts`). The build fails on a new one, so each gets a rule.
- Run logs stamp the time in UTC (`tests/lib/log.sh`), so a public log doesn't say which time zone
  the person running it was in.

## Getting the skill

Lead with the standard installer, which puts the skill into Claude Code, Codex, Goose and 70-odd
other agents: `npx skills add Beige-Coffee/buzz-selfhost --skill self-host-buzz`. Keep the
download as a fallback. Later, propose the skill to block/buzz at `skills/self-host-buzz/` (the
installer finds a root `skills/` folder), with two separate contributions: the pairing fix for
block/buzz#7721, and a CI job that runs the local setup on every change to the bundle.

## Before testers get the link

The owner's call (2026-10-05): the public site carries no "untested" labels and no test-version
label; test status lives in [research.md](research.md). The skill's steps, which the site renders,
leave test status out too. The site's footer links "Source on GitHub" and "Report a problem" (this
repo's issues), and the site's Get ready list covers what a new user needs first: connect over SSH
once yourself, a user whose sudo doesn't ask for a password, DNS only on Cloudflare with no stray
AAAA record, and an agent on a Mac or Linux computer with python3, bash and curl.

Still to do before sharing the link:

1. **Done 2026-10-06, on DigitalOcean instead** (no personal AWS account): it passed, and taught the
   skill and the site about a domain's old address staying cached on the user's computer. The
   original plan: **an agent plays a brand-new user** on AWS with a real domain: Ubuntu 24.04 on a t3.medium, a
   new key pair (`.pem`), the launch wizard's default security group (SSH only), the `ubuntu` user,
   a subdomain on Cloudflare (DNS only, and note what happens left Proxied), the skill installed
   with `npx skills add … -g`, and the site's VPS prompt as written. Nothing preset: no known_hosts
   entry, no prepared SSH command. The point is whether the site's Get ready lines (allow HTTP and
   HTTPS, attach an Elastic IP, connect once, `ssh-add` the `.pem`) are enough. Needs the owner's
   AWS credentials, a Cloudflare token limited to that domain's DNS, and approval to spend; tear
   down the instance, the Elastic IP and the DNS record after.
2. **The owner follows the site by hand** as a new user (planned for 2026-10-06).

## Silo, invites, the owner, reporting problems (2026-10-12)

The skill follows the bundle at the installed tag: older tags keep the MinIO swap, newer ones skip
it. Every Compose upgrade compares the stored files before and after, and going back means the
pre-upgrade backup on the old tag. The skill points to Desktop's Settings, Invites for adding
people and making invite links, and says the owner can be changed. When a check fails and
troubleshooting has no fix, the agent drafts a masked issue and files it only with the user's OK;
the Setup problem form has the same fields. The site follows: Silo in "What's inside your relay",
"One address per community" in place of "No invite links", and `DEFAULT_TAG` at `sha-30873ba`.

## When the skill moves to block/buzz

The site's footer links ("Source on GitHub", "Report a problem", marked by a comment in
`site/index.html`) and the `npx skills add` command (`SKILL_REPO` in `site/src/scenes/agent.ts`)
must point at block/buzz instead of Beige-Coffee/buzz-selfhost.

## Copy and style

- Meta description: "You're a grown-up. Run your own Buzz server."
- No "promises" box and no "Tested on" line in the setup guides.
- The hero says why to run your own (2026-10-26), in one row of four under the buttons:
  independent of Block (it keeps running if Block moves on), no lock-in (your data, your
  decisions, free to switch to a fork), yours to customize (build a feature instead of waiting
  for one), private (everything can run on your hardware, behind your firewall). A call with
  Spiral's open-source PMs asked for the why up front; a longer two-by-two version took too much
  room. Reworded on 2026-11-06 (The launch review). On 2026-11-23 the owner cut "even if Block
  moves on" and replaced "your decisions, free to switch to a fork" as vague: no lock-in now
  reads "Your data, your code. Free to change anything you like". On 2026-11-24 the owner
  picked "Your data sits in your own database, and the code is open source" instead, since
  changing anything was already the customize card's point.
- Block's hosted option is named Builderlab (owner's call, 2026-11-24). Block's support pages
  call it hosted communities, run through Builderlab, and buzz.xyz is the product and support
  site. How it works, the setup question's hint and the skill now say Builderlab.
- Choose by requirements recommends Builderlab to someone who wants no infrastructure (owner's
  call, 2026-11-24). "Where will it run?" has a Block's servers answer. It hides the connect
  question, and its card says what Block holds, that a hosted community can't move later
  (#6803), and links to Block's own guide.
- The Setup section is calmer (owner's pick of 2026-11-24, from three mockups, with his changes). The
  agent path opens with Before you start: one chip per item, each opening to its key facts, any
  warning, and the rest in folds inside it. The server chip says the four providers are examples
  and any provider works if the server matches. Then three stacked steps: Install the skill, Paste
  the prompt (the whole prompt, with its blanks), and Answer when it stops, which lists everything
  the agent does in order, each opening to what happens. Follow the steps yourself shows each step
  as a card: its title, a one-line summary (src/data/summaries.ts, which the build requires for
  every step), its commands, and the paragraphs behind a Show details button.
- The site says it isn't Block's (owner's call, 2026-11-24), as plugins.buzz does: "A community
  project, not an official Buzz or Block site." in a dark line above the nav and in the footer. The
  README and SKILL.md say the same, with no one named as the author.
- "How should you set up roles?" became "What are the membership roles?" (owner's call, 2026-11-24): the guide
  hasn't worked with enough communities to recommend who should hold which role. Its dark card,
  labeled The roles instead of Recommended, says what the owner, admins, members and Staff are and
  can do. The table and the click-through stay, and the notes describe rather than advise. "How do
  you moderate?" got the same treatment: its card, labeled How it works, says what the tools do and
  where each works (the moderation screens, or the buzz command line), with no advice per kind of
  community. The other Operations answers lost their Private team and Open community rows the same
  day. Where a card describes, it's labeled How it works, and its rows split by situation (one person
  or a group, notifications on or off, an open or view-only welcome channel); where its advice follows
  from how Buzz works (keep links short, ban when you remove, keep server access small), it stays
  Recommended. The agent answers keep their rows: they rest on the security guidance (what a
  stranger's message can make an agent do) and on the providers' own terms, not on how a community
  runs.
- How do you keep a record of who did what? now says what the relay records and how to read it
  (owner's ask, 2026-11-24), from block/buzz's source: the audit log (every stored event and every
  upload, with who, what, which object and a hash chain; `BUZZ_AUDIT_ENABLED`, on by default; no
  message text and no sign-ins), the moderation actions and the staff changes. Buzz has no screen for
  any of them; its Moderation screens show open reports and current restrictions only. A prompt asks
  your agent to read the audit log, and operations.md gained `buzz moderation audit` (not tested).
- Can you require approval before an agent joins? says plainly that it's a relay setting,
  `BUZZ_ALLOW_NIP_OA_AUTH`, on in Block's bundle and chart (owner's question, 2026-11-24). Adding the
  agents to keep comes first in its drawing, since the rest are locked out. A prompt for your agent
  follows, with the setup menu the operations answers use; the skill's operations.md holds the steps
  and asks which agents to keep. "What members see" names the relay's refusal and Buzz's Couldn't
  finish. The build checks the operations.md sentences it rests on (OPERATIONS_SAYS). No drawing of
  the error yet: none was captured, and drawings follow real captures.
- "How do you keep an agent safe?" became "How do you keep your data and community safe with agents?"
  (owner's calls, 2026-11-24): the risk is to your data and your community, not to the agent, and the
  answer explains rather than picks. Its card, labeled How it works, says an agent runs with no sandbox
  and doesn't ask before it acts, and gives each community's threat profile: in a private team, a
  shared document or a taken-over account can still carry a trick, and in an open community anyone
  can (security.md: the same care, with less urgency). "Where it can run" then gives four places, each
  with what the agent can reach there and what that puts at risk: the computer you use every day, a
  spare computer or a virtual machine, Block's hosting and your own server. "The risks" keeps to
  risks. Nothing suggests giving an agent only some files on your own computer: Buzz gives it no
  sandbox (Codex runs with danger-full-access and approval policy never, Claude with
  bypassPermissions), and its workspace is only the folder it starts in. The wording stays with what
  the source shows: your files, your SSH keys and the tools you're signed in to, not every file or
  every saved login, since macOS still asks before some folders and most saved passwords.
- How do you keep an agent always online? lets you choose a place (owner's ask of 2026-11-24): each card
  shows its own steps under the cards, and choosing it again hides them. Your laptop, A computer that
  stays on and Hosted by Block are click-throughs of Buzz's screens; Your own server leads to its own
  answer. A computer that stays on is no longer Recommended or highlighted. The click-throughs reuse
  the first-run drawings from the identity answer and the Agents drawings, plus two from a capture of
  Buzz 1.0.6 that day: the Harness menu (Builderlab under Remote; Claude, Codex and Goose under Local)
  and Create agent with Codex. Nothing was created during the capture. The hosted steps follow
  Builderlab's README (block/buzz-app, 2026-11-19), and the build checks the skill sentences the other
  steps rest on. A link to a part inside hidden steps (`#agent-on-steps`) shows them, and a search that
  only a click-through's later step holds opens that step.
- How should you run agents? is out for now (owner's call, 2026-11-24). Its overview of four kinds of
  agent read as vague, and a rewrite as four rules per community, behind a Private team and Open
  community switch, didn't make the cut either. The rules were: a computer of its own, only what its
  job needs, a provider the team approves and a team agent on a server; in an open community, always
  a separate computer, never a private channel, a helper's own key, and a choice about members' agents.
  The Security section's first rule links to How do you keep an agent safe? instead, and an old
  `#agents` link opens that answer too (faq.ts, MOVED), since a post links to it.
- "How should you write an agent's instructions?" became "How can you instruct your agents?" (owner's
  call, 2026-11-24): what to write is a matter of taste. Its card, labeled How it works, says where the
  instructions go and that Buzz's own rules come first. Tips follow the click-through: each line of the
  skill's example carries the tip from Block's support page it follows, the dark card lists the rules
  you can leave out, and a card says what to add in an open community.
- Every note folds under Good to know, a single one too (owner's ask, 2026-11-24: detail notes get in
  the way). Approving each agent left How do you moderate? for a question of its own in Agents, "Can
  you require approval before an agent joins?", with the two settings as cards and the catches as
  notes. How do you moderate? links to it.
- The site never talks about testing (2026-10-25): the tests are why its advice can be trusted,
  not part of the advice. The skill and these docs keep their test notes, since agents and
  maintainers use them; `site/build/skill.ts` (`CURRENT`) strips them from the skill text the
  site shows.
- No test dates anywhere in the guide, site or skill (owner's call of 2026-11-23): say what was
  tested and with which versions ("tested with relay 0.3.0"), never when. Dates that name a
  version (an image "from 2026-10-15 or later", the app's release) stay. Test dates live in
  `tests/` and these docs.
- No mentions of the Block engineering blog post the guide started from.
- No em dashes; avoid filler such as "just" and "simply".
