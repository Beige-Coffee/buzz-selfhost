---
name: self-host-buzz
description: >
  Set up and operate a self-hosted Buzz relay (github.com/block/buzz): the Docker Compose bundle
  on a VPS or your own hardware, a local test on this machine, a relay reachable only over a
  Tailscale network, Block's Helm chart on Kubernetes, or the bundle in a confidential VM on AWS
  or Phala Cloud, which its host can't read. Covers keys, the permanent URL, HTTPS,
  members, backups, restore and upgrades. Use when someone wants to self-host Buzz or run a Buzz
  relay, or to add members to, back up, restore or upgrade one.
license: Apache-2.0
compatibility: Runs from macOS or Linux (Windows isn't tested) with python3, bash and curl. Then Docker (and Node.js on Phala Cloud, or the AWS CLI on AWS), or kubectl and helm, depending on the setup.
metadata:
  tested-image: 0.3.0
  tested-digest: sha256:84f34c5b801192665b1a05939518d746f25184babf4d6e927d0de7e12e9c5674
  tested-commit: 75d38b6c2d5f357348288ded8c15aba15f765ea5
---

# Self-host a Buzz relay

A Buzz community lives on a relay: a Rust server, plus Postgres (messages, channels, members), an
S3 store for uploaded files and git repositories (Silo or MinIO), a folder of scratch space for
git, Redis (who's online) and an `.env` file (the relay key and passwords). This skill installs
one, checks every step, and runs day-two tasks. Test records name the versions and setups
exercised; source review and syntax checks do not establish a successful install or restore on a
newer image. Read the
[security guidance](references/security.md) before opening invitations or connecting an agent.
This skill is a community project, not an official Buzz or Block skill.

People use the relay from the Buzz desktop app. These steps describe Buzz 1.0
([block/buzz-app](https://github.com/block/buzz-app/releases/latest)), released as stable v1.0.0 on
2026-11-10.
Buzz 0.X is the earlier app from block/buzz, versions 0.5 and older, which Block now calls
deprecated. It still works with the same relay; where its screens differ, the steps say so.

## Rules

1. **Never print a secret.** Don't `cat`, `echo`, `grep` or paste `BUZZ_RELAY_PRIVATE_KEY`, any
   secret in `.env` or `secrets.env`, any Kubernetes value holding a key or password, a Tailscale auth key, the key
   file `~/buzz-identity.key`, or any secret key. These print every secret at once, so their
   output goes to a file or nowhere, never the screen: `./run.sh config`, `docker compose config`,
   `docker inspect`, `helm get manifest`, `helm get all`, `kubectl get secret -o yaml`. Generate
   keys straight into their file. When a check needs a secret, check its length, never its value.
   Reviewed checks in these files select nonsecret output. `run.sh start`, `status` and
   `list-members` and `docker compose ps` are useful status checks for this configuration.
   Do not assume `kubectl describe`, `helm get values`, install notes or logs are safe: inline
   environment values and custom settings can contain credentials. Select only the fields needed.
   The relay's log names who read what and from
   where, so show only the lines a check needs:
   `docker logs --tail 300 buzz-prod-relay-1 2>&1 | grep -v 'buzz_relay::access' | tail -40`, or on
   Kubernetes the same filter on `kubectl -n buzz logs deploy/buzz -c relay --tail 300`.
   The user copies the relay key into their password manager themselves, in a terminal window of
   its own: some agents' apps can read their own terminal panel.
2. **Ask first** before anything that costs money, changes DNS, deletes volumes or data, changes a
   firewall, changes the user's account settings, or stops or changes another program on the
   machine. A public server serves ports 80 and 443 to the internet: confirm that when you confirm
   the setup. Use only the access the user gives you:
   if a server's address or login is missing or doesn't work, ask, rather than looking it up with
   cloud credentials found on the machine.
3. **Check every step.** Run the step's check and show only its nonsecret output. Require the
   expected output and a successful command. Handle a documented exception explicitly, such as
   `grep -c` returning 1 when the expected count is 0; never accept a failed query as empty success. At the first failing
   check, stop and look it up in [troubleshooting](references/troubleshooting.md); if it isn't
   there, see [When something fails](#when-something-fails). Run the steps one at a time, in
   order, and each check only after its step has finished: a check run alongside its step fails
   for no reason. Some steps take minutes (Docker's install, the clone, the first start): if your
   command tool stops waiting first, the server keeps going, so wait for the step to end before
   its check.
4. **The URL is permanent.** The relay keys the community on the exact `RELAY_URL`; changing it
   later starts an empty community. Confirm the domain with the user before it's written. Names
   derived from an IP address (`203-0-113-10.sslip.io`, `nip.io`) die with that address: use them
   only for tests.

## 1. Pick the setup

Unless the user already said, ask the guide's three questions, in order, and skip what an answer
settles:

1. **What it's for:** trying Buzz themselves, or a community people will use. Trying it is a local
   test on this computer, and the other two don't apply. Neither a test nor a community
   hosted on Builderlab, Block's hosted service, can move to a server later: a server starts a new
   community.
2. **Where it runs:** a server they rent (a VPS), a confidential VM on AWS or Phala Cloud (a
   rented server whose host can't read the data), a machine they own, or their Kubernetes cluster.
   For a confidential VM, ask which cloud. AWS keeps SSH, logs, backups and upgrades, costs about
   $76 a month, and needs an unlock from their computer after every restart. Phala Cloud needs no
   unlock and its report covers the whole server, but it has no SSH or backups, costs about $87 a
   month, and its key service was breached in November 2026. Each file lists the rest.
   Anything else isn't covered here; the closest is a VPS.
3. **How people connect:** over the internet, for a team or an open community, or only through
   their VPN (Tailscale), where every member runs Tailscale, phones included. On Kubernetes,
   phones can't pair over a private network yet, so for phones there, suggest a private VPS.

Then read only the file for that setup:

| Setup | Read | Mode |
| --- | --- | --- |
| Local test on this machine | [compose.md](references/compose.md) | `local` |
| A VPS or own hardware, public | [compose.md](references/compose.md) | `server` |
| A VPS or own hardware, private network | [compose.md](references/compose.md) | `private` |
| Kubernetes, the chart's quickstart profile, public or private network | [kubernetes.md](references/kubernetes.md) | |
| A confidential VM on AWS, public | [confidential-vm-aws.md](references/confidential-vm-aws.md), then compose.md | `public`, then `server` |
| A confidential VM on AWS, private network | [confidential-vm-aws.md](references/confidential-vm-aws.md), then compose.md | `private` |
| A confidential VM on Phala Cloud, public | [confidential-vm.md](references/confidential-vm.md) | `public` |
| A confidential VM on Phala Cloud, private network | [confidential-vm.md](references/confidential-vm.md) | `private` |

On Kubernetes, the tested install is the chart's quickstart profile (Postgres, Redis and MinIO in
the cluster, one replica) on a cluster with one x86 node; if the user asked for production, say
so and point to the chart's production profile, which isn't tested here. A local test never
migrates: a server gets a new URL, so a new community. For members, backups, restore and upgrades
on a running relay, read [operations.md](references/operations.md).

## 2. Inputs, for every setup

`$SKILL` below is this skill's folder (where this file is): run the scripts by that full path,
from wherever the agent runs. They need `python3`, `bash`, `curl` and internet access, on macOS or
Linux (Windows isn't tested). On a Mac without Apple's developer tools, the first `python3` opens
an installer instead: ask the user to run `xcode-select --install` first.

- **Owner.** The owner's public ID, an npub, in one of three ways. Buzz 1.0 itself makes a key only
  through a Builderlab account, which is Block's, so the first uses
  [nak](https://github.com/fiatjaf/nak), the open-source Nostr command-line tool:
  - **A new key, on the owner's computer** (recommended where Buzz isn't set up yet: it holds one
    key per computer, and only Settings, Identity, Remove from device removes the one it has). There, never on the
    server, check `command -v nak`. Without it, ask before installing it: `brew install nak`, or a
    binary from its [releases](https://github.com/fiatjaf/nak/releases). Then run
    `(set -C; umask 077; nak key generate | nak encode nsec > ~/buzz-identity.key) && nak key public < ~/buzz-identity.key | nak encode npub`.
    It writes the private key to `~/buzz-identity.key`, a new file only they can read, and prints
    only the npub. It never prints the private key, and `set -C` stops it from overwriting a file
    that's already there. If the agent doesn't run on the computer the owner will use Buzz on, the
    user runs it there. Never read, print or copy the file: the user imports it into Buzz in
    section 4, and then deletes it.
  - **An identity they already use** in Buzz 1.0: Settings, Identity, Copy Buzz ID on
    the Buzz ID card (it copies the npub), on the computer they'll use. An npub from anywhere else
    may be an old identity.
    In Buzz 0.X the npub is on the Join screen, and on that computer Buzz 1.0's Join with an
    invite link and I've used Buzz before both offer to continue with it.
  - **A Builderlab account**, which is Block's: I'm new to Buzz on Buzz 1.0's first screen. Buzz
    makes the key and links it to that account, and Block can keep a copy; creating the account
    asks for their details. When Buzz asks for a community, they quit it, open it again and choose
    Continue without signing in, then ⌘, (Ctrl+, on Windows and Linux), Identity,
    Copy Buzz ID on the Buzz ID card (not tested).

  If the user gives an npub without saying where it came from, ask before the step that writes it;
  the steps before it can run meanwhile. Changing the owner later takes a restart, and the old
  owner stays on as an admin (operations.md).
  `OWNER_HEX=$(python3 $SKILL/scripts/npub-to-hex.py <npub>)`. It checks the npub's checksum, so
  a mistyped or cut-off one fails instead of making a stranger the owner.
- **Image.** Use the image this skill recommends, for installs and upgrades alike: `tested-image`,
  `tested-digest` and `tested-commit` in this file's metadata, which some agents don't show, so
  read all three from the file. It is Block's relay release 0.3.0, pinned by digest.
  `tested-commit` is the block/buzz commit that release was built from, which its name doesn't
  say. The Compose bundle is checked out there, so the two match (compose.md step 4).
  ```bash
  TAG=$(awk '/^  tested-image:/ {print $2}' "$SKILL/SKILL.md")
  DIGEST=$(awk '/^  tested-digest:/ {print $2}' "$SKILL/SKILL.md")
  COMMIT=$(awk '/^  tested-commit:/ {print $2}' "$SKILL/SKILL.md")
  ```
  Check: `echo $TAG $DIGEST $COMMIT` prints the release, like `0.3.0`, a `sha256:` digest and a
  40-character commit. Tell the user which release. Once the setup has pulled the image (compose.md
  step 6, kubernetes.md step 6 or P6), its digest must be `DIGEST`; if it isn't, stop: the tag no
  longer names the image this skill recommends. Only if the user asks for the newest image:
  `TAG=$(python3 $SKILL/scripts/pick-tag.py)` prints the newest commit on main that has one, as a
  tag like `sha-1a2b3c4`, `COMMIT=${TAG#sha-}` is that commit, and
  `DIGEST` stays unset. Tell them this skill hasn't run that image, and that the newest has broken
  upgrades before: images from 2026-10-30 to 2026-11-05 looped at start when they upgraded a relay
  with members (block/buzz#8802). Buzz 1.0's New chat needs an image from 2026-10-15 or later,
  which has channel labels; older images, such as `sha-30873ba`, refuse it.
- **Domain.** `server`, Kubernetes and a public confidential VM need the community's permanent
  domain, such as `buzz.example.org`. `private` uses the machine's Tailscale name, found in its
  setup, Kubernetes on a private network the name kubernetes.md builds, and a confidential VM on a
  private network the name confidential-vm.md step 3P builds. `local` needs none.

Then:

| Mode | `HOST` | `RELAY_URL` | `ORIGIN` |
| --- | --- | --- | --- |
| `server`, Kubernetes, a confidential VM | `$DOMAIN` | `wss://$DOMAIN` | `https://$DOMAIN` |
| `private` | the Tailscale name | `wss://<name>` | `https://<name>` |
| `local` | `localhost` | `wss://localhost` | `https://localhost` |

**SSH to a server.** An agent's shell can't answer SSH's questions: the new server's fingerprint,
or a key's passphrase. Before the first server step, ask the user to connect once from their own
terminal (`ssh <user>@<server> true`), which saves the server's host key. A key with a passphrase
goes into their SSH agent first (`ssh-add <key file>`); an AWS key is the `.pem` file from the
console, and its user is `ubuntu`. For a server the user created minutes ago,
`-o StrictHostKeyChecking=accept-new` on the first call also works; ask first. Then put
`-o BatchMode=yes` on every ssh call, so a missing key fails at once instead of waiting for input.

**One shell per command?** If each command runs in a fresh shell (one SSH call per command),
nothing carries over: `cd ~/buzz/deploy/compose` in every call once it exists, and set `SKILL`,
`TAG`, `DIGEST`, `COMMIT`, `DOMAIN`, `OWNER_HEX`, `HOST`, `RELAY_URL`, `ORIGIN` and, on Kubernetes,
`KUBECONFIG` (without it, `kubectl` falls back to another cluster) again in every call that uses
them, with the values this task started with (`pick-tag.py`, if used, can return a newer tag than
the checkout mid-task). Send a server step as `ssh <server> 'bash -s' <<'EOF' … EOF`, with the
variables set at the top: the quotes keep `$(…)` from running on the agent's machine instead. In
such a script, a command that reads input takes the rest of the script as its input, and the
script ends early: give `< /dev/null` to `apt-get`, `docker compose exec` and the `./run.sh`
commands built on it (`add-member`, `remove-member`, `list-members`), unless the line already
reads a file with `<`. Sending a Tailscale auth key (compose.md 2P) takes stdin for the key, so it
goes in an SSH call of its own.

## 3. Check it, for every setup

Once the setup's own steps pass, run from this machine:

```bash
bash $SKILL/scripts/check-relay.sh "$ORIGIN"                          # Kubernetes
bash $SKILL/scripts/check-relay.sh "$ORIGIN"                          # confidential VM on Phala Cloud
bash $SKILL/scripts/check-relay.sh "$ORIGIN" <public IP>              # public server: 3000 and 5000 closed
bash $SKILL/scripts/check-relay.sh "$ORIGIN" <public IP> 80 443 3000 5000  # private server: nothing public
CA_FILE=local-ca.crt bash $SKILL/scripts/check-relay.sh "$ORIGIN"     # local, from buzz/deploy/compose
```

`<public IP>` is the server's public address. On a VPS, it's the one you SSH to. On your own
hardware, it's the home network's public address, which `curl -4 -s https://checkip.amazonaws.com`
shows on the machine. It isn't the address you SSH to. On Kubernetes, use the address and ports
kubernetes.md gives. On AWS, use the public or private server line with the server's address. A confidential VM on Phala Cloud needs none: Phala's gateway passes only HTTPS for the
domain, and nothing at all on a private network, where the check runs from a device on the tailnet. A local test's certificate comes from compose.md step 12. Every
line must say `PASS`: the relay answers, reports its version, names its own identity and has
channel labels (what Buzz 1.0 needs to join and to start chats), takes WebSocket connections
(what Buzz joins over), lets Buzz 0.X in (CORS), phones can reach its pairing service, and it offers
push capability. That advertisement does not test notification delivery: use the locked-phone
check in [phones and notifications](references/mobile.md). A setup without an advertised pairing
or push capability prints `SKIP` for that line. A new certificate can take a minute or two on the first
request; the script waits. If this computer still has the domain's old address cached, put
`RESOLVE_IP=<server IP>` before the command to check the server directly.

## 4. Join

Tell the user to open Buzz 1.0 on the owner's computer. On its first screen they choose Join
with an invite link, paste `$RELAY_URL` into "Community address or invite link" and choose Continue: Buzz looks
the community up first, so the relay must be running. Under Connect to your community they choose
Use an existing key, drop the key file from section 2 (`~/buzz-identity.key`) on the page or pick it
with Browse, check that the "Public identity" it shows is the owner's npub, and choose Continue with
this key. A Builderlab owner on a new computer chooses Sign in with Builderlab there instead. If
Buzz already holds the owner's key, from an identity they use or the Builderlab account section 2
made, it opens past that screen (after Continue without signing in, if it asks): with no community
yet, on Join a community, where they paste the address into "Invite link or community URL" and
choose Join; otherwise they use the community button, below (not tested). The `https://` form of the
address works too; `ws://` and `http://` addresses don't. In Buzz 0.X, paste the same address into
its Join a community screen. With the key file, once Buzz has joined, the user saves the key in a
private vault in a team-approved password manager (Settings, Identity, More options on the Buzz ID
card, then the masked private-key field and Copy). They confirm the saved entry is recoverable and
clear the copied value from the clipboard before deleting the temporary file:
`rm ~/buzz-identity.key`. To join another community later, it's the community button, then Join a
community, whose box takes a community address or a whole invite link.

**People.** Each member needs a key. They can make one on their own computer with nak, as the
owner's step above does (the guide's site shows the same command), or with a
Builderlab account, which is Block's: I'm new to Buzz on Buzz's first screen asks for their details,
and Block can keep a copy of the key. The owner invites them from Buzz 1.0 with a link: Settings,
Community admin, Membership, the Invite tab, then Copy link (in Buzz 1.0.0: Invite members, then
"Invite with a link"). Anyone with the link can join until it expires: they choose Join with an
invite link on Buzz's first screen and paste it into "Community address or invite link", or open it and choose Accept invite in Buzz. To add
someone without a link, they send the owner their npub. The nak command prints it when it makes
their key, and Buzz 1.0 shows it on "This community needs an invite" before they've joined, and in
Settings, Identity after. The owner adds it from the server
([operations.md](references/operations.md)): no Buzz release since 1.0.1 can add an npub
([features.ts](https://github.com/block/buzz-app/blob/f315ef59b87160d23f5789f4e1458d753674cd8a/src/bundled/moderation/features.ts#L2)),
and Buzz 1.0.0 did it with "Add directly". On a confidential VM on Phala Cloud, invite links are the only way:
there's no server shell to add an npub from. In Buzz 0.X, the same things are in Settings, Invites. `Relay request failed (403)` in
Buzz 1.0, or `Not a member yet` in Buzz 0.X, means the relay works but doesn't know that identity
([troubleshooting](references/troubleshooting.md)).

New members join any starter channel an owner or admin turns on: Starter channel,
in a public channel's Channel settings. That covers invite links (and Buzz 1.0.0's Add directly); people
added with `add-member` from the server's command line aren't added to it. Everyone finds open
channels in Search, Channels. Opening the Invite tab (Invite members in Buzz 1.0.0) makes a link at
once, valid for 30 days with no use limit (3 days before Buzz 1.0.14), and each change of its expiry
or use limit makes another.
On relay 0.3.0, Never expires makes no link, and Buzz says "This relay can't make permanent links
yet. Choose an expiry instead." Membership's Links tab lists and revokes links only on a newer
relay. On 0.3.0 its list doesn't load and Revoke fails.
This guide has no single-link cancellation procedure; banning an issuer revokes its v2 links, while
legacy links differ. For one person choose 1 use and 1 day. Only the owner and admins make links,
so with no admins, only the owner invites.

**Before anyone joins by phone.** After someone joins with an invite link, Buzz on iPhone looks for
open channels named `general` and `welcome-everyone`, and creates any that's missing, which makes
that person its owner
([the app's setup](https://github.com/block/buzz-mobile/blob/ab1db81d8d29681d962f8cdf6d4ab2a83465c8ac/lib/app.dart#L151-L234)).
If the relay refuses, their join stops at "Starter channels could not be set up". Since Buzz 1.0.0,
the owner's Buzz creates an open `general` and makes it a starter channel the first time it opens a
new, empty community
([first-channel.ts](https://github.com/block/buzz-app/blob/5a21469faa8c53d20105d58c592a48f68c6dcf7c/src/bundled/channels/first-channel.ts#L13-L26)),
and the relay refuses a second open channel with that name. So before the first invite, the owner
checks that `general` has Starter channel turned on (if `general` is missing, they
create it as an open channel), then creates `welcome-everyone` as an open channel and turns on the
same setting there. Phones skip an archived channel or a forum with either name, so new members
miss that channel. An older phone app also stops when a starter channel that a phone created was
later made private (block/buzz#9377). Block fixed that on 2026-12-17
([block/buzz-mobile#89](https://github.com/block/buzz-mobile/pull/89)), and a phone app with the fix
skips that channel. This guide hasn't checked which App Store version has it. Give a private channel
another name. Phones ignore a private `general` or `welcome-everyone`, and add an open one if none
exists. Pairing a phone from the desktop app doesn't run this.

**A welcome channel.** Phones open `welcome-everyone` after joining, so it makes a good welcome
channel, with `general` left open for talk. For an open community, make it view-only so the welcome
message isn't buried; a private team can leave it open, so people reply there. In Buzz: the
channel's Manage members, then
General access, View only, before anyone is invited (people already in it keep their role). People
who join it can read, and can't post or react
([View only](https://github.com/block/buzz-app/blob/f315ef59b87160d23f5789f4e1458d753674cd8a/src/features/channels/general-access.ts#L34-L46)
gives them the guest role). Buzz can't greet people by itself: workflows have
[no trigger](https://github.com/block/buzz/blob/75d38b6c2d5f357348288ded8c15aba15f765ea5/crates/buzz-workflow/src/schema.rs#L38)
for someone joining, so a personal welcome takes an agent that watches for new members and
messages each one.

**Removing people.** Remove someone in Buzz 1.0 (Settings, Community admin, Membership, the … on
their row, Remove): that also disconnects them and their agents. `./run.sh remove-member` only
deletes the membership: an open connection keeps reading new messages, private channels included,
and can post, until the relay restarts. So after a command-line removal, restart the relay
([operations.md](references/operations.md)). A removed person can rejoin with any invite link that
hasn't expired; a ban keeps them out, from Buzz 1.0's moderation screens on a public Compose setup
(compose.md, Moderation console) or from the command line elsewhere (operations.md).

**What stays private.** Tell the user, plainly: only members can read, post or open files, but
files are shared with the whole community, not one channel. Any member with a file's link can open
it, even from a private channel or a direct message they aren't in. Removing someone from a
channel, or deleting a message, doesn't take its files back; removing them from the community does.
The recommended image can limit a file to its channel (block/buzz#9077), with
`BUZZ_MEDIA_READ_MODE`, which defaults to `off`. These steps leave it off, and this skill has not
tested it on.
Before enabling it, follow [Block's rollout guide](https://github.com/block/buzz/blob/75d38b6c2d5f357348288ded8c15aba15f765ea5/docs/operator-private-media.md),
including its app, mobile and editing compatibility checks. Until then, keep files that not every
member may see out of Buzz. Ordinary conversations, DMs and uploaded files are not end-to-end
encrypted: whoever runs the server, or holds a backup, can read that content. The relay's log names each member with what they read,
so treat logs like the data.

**Phones.** Read [phones and notifications](references/mobile.md) for the gateway settings,
platform limits and a real delivery check. After joining from the desktop app, the user opens Settings, Mobile app (Buzz 0.X:
Settings, Mobile), whose page is headed Pair mobile. A build without Builderlab sign-in names the
entry Pair mobile too. In the Buzz app on the phone they choose Add community, scan the QR code, and
enter the six-digit code the desktop shows (older phones show a code to compare instead). Then
they choose Codes match on the desktop, which sends their identity to the phone; if the digits
don't match, they cancel and start again. Pairing copies
their private key to the phone: pair where nobody else can see the screen. This
needs the pairing service, which every setup's steps add (`check-relay.sh` says `PASS` for phone
pairing) except Kubernetes on a private network, which isn't covered yet, and the local test. On a
private network the phone needs the Tailscale app on. The supported server and private-network
setups turn on iPhone notifications (`BUZZ_PUSH_ENABLED=true`). Test a DM and an explicit mention
with the official iPhone app; other eligibility depends on client preferences and subscriptions.
Wake-ups pass through Block's gateway,
`push.buzz.xyz`. Tell the user what that shares: no message text, sender or channel passes through
the gateway or Apple, because the phone fetches messages from this relay; but Block's gateway sees
this relay's public key, its server's address and when it wakes which phone, and it keeps each
phone's Apple push token. Each member's iPhone signs up with `push.buzz.xyz` directly while push is
on, so Block also sees the phone's IP address and which relays it uses
([the gateway's records](https://github.com/block/buzz/blob/75d38b6c2d5f357348288ded8c15aba15f765ea5/crates/buzz-push-gateway/src/model.rs#L59-L91)).
Apple sees when a phone is woken. Block calls push experimental, and delivery is best effort.
`BUZZ_PUSH_ENABLED=false` turns it off. Tested on public VPSs with relay 0.3.0.

**Local agents.** Buzz 1.0 can run agents on the user's computer, each with its own key that the owner's
identity vouches for. The relay admits them through the owner's membership, which every setup here
allows (`BUZZ_ALLOW_NIP_OA_AUTH=true`), so no agent needs adding as a member
([operations.md](references/operations.md)). These local agents answer only while Buzz is open on that computer
and it's awake. Each works in `~/.buzz` unless given its own Workspace, so agents in different
communities share that folder. For an agent's instructions, its harness, keeping one answering all
day, an agent on the user's own server without Buzz, or getting agents to work together, read
[agents.md](references/agents.md).

**Keys.** Buzz 1.0 keeps a person's private key in that computer's keychain. A key made with
nak, or brought in with Use an existing key without signing in to Builderlab, stays
only there: tell everyone to keep a copy in a password manager (Settings, Identity, More options
on the Buzz ID card, then the masked private-key field and Copy). If Buzz later asks to sync the
key with Builderlab, "I will manage my own key" keeps it off
Block's servers. With a Builderlab account, Block can keep a copy and gives it back to whoever
signs in to that account. On a new computer they choose Join with an invite link, paste the community's
address and choose Continue, then Use an existing key with the saved key; membership stays on the
relay, so nobody has to add them again, and they join each other community again by its address.
Local agent runtimes, credentials and workspace files need separate recovery. Where Buzz offers
Import an agent, stop the old runtime and check what settings
transfer; a human-key backup alone does not back up those files. An operator can transfer community
ownership to a new identity ([operations.md](references/operations.md)); that does not recover the
lost private key.

## When something fails

If a check fails and [troubleshooting](references/troubleshooting.md) has no fix, draft a GitHub
issue for Beige-Coffee/buzz-selfhost, so the skill gets fixed: the setup and mode, the cloud or
hardware, the agent and model, the image tag, the failing step, and the command with its check
output. Mask IP addresses, domains, npubs and keys first (`<ip>`, `<domain>`, `npub1<masked>`,
`<hex>`), and leave out every secret (rule 1). Show the draft to the user, and file it only with
their OK. If `gh auth status` shows them signed in to GitHub:

```bash
gh issue create --repo Beige-Coffee/buzz-selfhost --title "Setup problem: <step>" --body-file <draft file>
```

Otherwise give them the text and https://github.com/Beige-Coffee/buzz-selfhost/issues/new, where
the Setup problem form asks for the same things.
