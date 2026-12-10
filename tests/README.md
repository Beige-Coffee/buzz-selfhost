# Tests

These run the guide's commands for real and check the result end to end: members post and
read, a non-member is refused, files upload and download, and a backup survives losing the
server's data. Test identities are made on your laptop, so servers only see public keys.

You need the `buzz` CLI, built from block/buzz (about a minute), or the one inside Buzz 1.0's app
(`/Applications/Buzz.app/Contents/Resources/bin/buzz` on a Mac), built from the block/buzz commit
the app pins:

```bash
git clone https://github.com/block/buzz.git && cd buzz
cargo build --release -p buzz-cli --bin buzz
```

Railway was removed from the guide and the skill on 2026-11-02 (`docs/decisions.md`, "Railway is
out"). Its runs below are kept as history.

## VPS path: `smoke.sh`

On a fresh Ubuntu 24.04 x86 server (4 GB) you can SSH into as root, with a domain that
resolves to it. `<ip>.sslip.io` works without any DNS setup, e.g. `203-0-113-10.sslip.io`.

```bash
BUZZ_CLI=path/to/buzz SSH_KEY=path/to/key bash tests/smoke.sh <server-ip> <domain> [image-tag [upgrade-tag]]
```

Every script's `image-tag` defaults to the image the skill recommends: it reads `tested-image` from
SKILL.md, so a pin move is an edit there and nowhere in the scripts. A tag is `sha-` and seven
hexadecimal characters, or a release such as `0.3.0`. The expected digest comes from
`tested-digest`. Local, VPS and private runs verify the pulled image; Kubernetes pins the workload
to that digest through the chart's `image.digest` value, by running kubernetes.md step 3's own
values block. A different tag requires `EXPECTED_DIGEST=sha256:...`; a different `upgrade-tag`
requires `UPGRADE_EXPECTED_DIGEST=sha256:...`. Missing or malformed digests stop the driver before
it contacts a server. An override cannot change the recommended tag's digest.

The Compose runs also check the bundle out at the commit the image was built from. `tested-commit`
in SKILL.md gives it for the recommended image, and an `sha-` tag names its own. A release's name
says nothing about its source, so any other release requires `EXPECTED_COMMIT=<40 characters>`
(`UPGRADE_EXPECTED_COMMIT` for an `upgrade-tag`), and nothing guesses it. On the server, each run
then checks that the pulled image names that same commit in its
`org.opencontainers.image.revision` label, so a wrong commit fails the run instead of passing
with a mismatched bundle.

A failed server phase stops the driver. In particular, a failed backup cannot continue into
wipe, and a failed ancestry or duplicate-name check cannot continue into an upgrade.

It installs with the guide's steps (`smoke-vps.sh install`), then from your laptop: the owner
creates a channel and posts, a member added by npub posts, a stranger is refused, a file goes
up and comes back intact, and an invite link from the owner lets a new identity join. Then it
backs up into a dated folder, deletes the checkout and the data volumes, restores onto a fresh
checkout with operations.md's guarded block, after its checks that the backup is whole and this
community's, and checks that messages, the file, members, the relay's identity and the community
all came back. Last, it upgrades: to `upgrade-tag` if given, after a fresh backup and the check
that no two open channels share a name, moving the bundle and the image together the way the
skill's operations.md says. It checks the same things again, plus that no
stored object went missing, that a file from before reads back intact from the store, that a
new upload works, and the partition audit operations.md describes. From a tag before 2026-10-07
to a later one, the upgrade moves the files from MinIO to Silo. Last, what Buzz 1.0 does: the
owner starts a chat (a private channel labelled `buzz.solo`, which needs channel labels) that
names an agent, and the agent, with its own key and the owner's NIP-OA attestation, posts in it
without being added as a member; its key alone, and an agent of a non-member, are refused. About
12 minutes.

## Local test: `smoke-local.sh`

The skill's local test on this computer, with Docker Desktop or Docker on Linux: the bundle at
`https://localhost`, served by Caddy with a certificate from Caddy's own local authority. It checks
the relay against that authority alone, with curl and a WebSocket client that answers the relay's
NIP-42 challenge the way Buzz 1.0's window does, so nothing on the computer has to trust it first.
Ports 80 and 443 must be free.

```bash
bash tests/smoke-local.sh [image-tag]
KEEP=1 bash tests/smoke-local.sh   # leave it running, to join it from Buzz 1.0
```

Without `KEEP=1` it removes the relay, its volumes and its folder at the end, with the skill's own
commands. With it, it prints how to remove them later. The old test of the plain local address
(`ws://127.0.0.1:3000`, `smoke-practice.sh`) is gone with that address: Buzz 1.0 refuses `ws://`.

## Private network: `smoke-private.sh`

The compose bundle on a server that's only on a Tailscale network: the relay bound to localhost,
`tailscale serve` for HTTPS, public ports checked closed. The member side runs from your machine,
which must be on the same tailnet. If your tailnet's access policy isn't the default, it needs a
grant that lets your devices reach port 443 (the guide's "Let your team reach it" step).

```bash
BUZZ_CLI=path/to/buzz SSH_KEY=path/to/key TS_AUTHKEY_FILE=path/to/authkey \
  bash tests/smoke-private.sh <server-ip> [machine-name] [image-tag]
```

## Kubernetes: `smoke-k8s.sh`

Block's Helm chart, quickstart profile, behind an ingress with a Let's Encrypt certificate. Needs a
cluster with an ingress class and a cert-manager ClusterIssuer (the guide's first Kubernetes step
adds Traefik and cert-manager), and a domain at the ingress; `<ip>.sslip.io` works.

```bash
KUBECONFIG=path/to/kubeconfig BUZZ_CLI=path/to/buzz bash tests/smoke-k8s.sh <domain> [image-tag]
```

## Confidential VM on AWS: by hand

`references/confidential-vm-aws.md` steps A1 to A6 on two `m6a.large` servers with SEV-SNP, then
`smoke.sh` and `smoke-private.sh` on them as on any server, on 2026-12-09. It needs an AWS account on a paid plan, the AWS
CLI, a domain whose DNS you can edit or a Tailscale auth key, an iPhone for the phone checks, and
about $0.10 an hour for each server while it runs. The two run logs are in `runs/`, from 2026-12-09
at 23:55 and 23:56.

## Results, 2026-12-09: a confidential VM on AWS

A public server (HTTPS on a domain) and a private one (Tailscale only), at once, in us-east-2, with
Block's bundle unchanged and the tested image `0.3.0`. Both passed: SEV-SNP on, the chip's report
checked on the Mac (AMD's chain, a fresh random value, debug off) with the measurement of AWS's
firmware release 20260814, the data disk in LUKS2 with its key never on a server disk, and
`smoke.sh` (135 passed on the public server, 56 on the private one). Five reboots each came back
locked, with Docker and Tailscale stopped and the relay silent, until `buzz-disk unlock`; after it,
`check-relay.sh` passed and the messages from before were there. The public server also passed a
stop and start onto new hardware with the same Elastic IP and the same measurement, an upgrade to a
newer image from main, and a backup, wipe and restore. Notifications reached a locked iPhone from
both, the private one on the second try: the first mention went out seconds after the phone's owner
joined the channel, as in the Phala run. A scan of each boot disk, files and raw device, found none
of the 7 secrets in `.env` and no message text. Not run on the private server: the upgrade, the
backup and the stop and start. Two servers for about 35 minutes each cost about $0.13.

## Confidential VM on Phala Cloud: no script yet

Block's bundle in a confidential VM on Phala Cloud, run by hand from `references/confidential-vm.md`
and the Confidential VM upgrade in `references/operations.md`, on 2026-12-09. It needs a Phala Cloud
account with billing, a domain whose DNS you can edit or a Tailscale auth key, an iPhone for the
phone checks, and about $0.12 an hour for each server while it runs.

## Results, 2026-12-09, second run: every confidential VM option

A public server (HTTPS on a domain) and a private one (Tailscale only), at once, with every image
pinned by digest. Both passed `check-relay.sh` 8 of 8, invite links from Buzz, posts with a file, a
DM, a refusal for someone never invited, phone pairing, notifications on a locked iPhone (a DM in a
conversation the phone already had, and a mention), a restart, an update in place and the
attestation: Intel's root, RTMR3 replayed from the event log, and the measured file byte-identical to
the local one. The public server also moved to a newer relay image from main in place. That kept the
data, the instance ID, the certificate, the relay key and the phone's notifications, without the
passwords file. Its first certificate needed a restart, because the DNS records went in after the
server first looked for them. The first message of a brand-new DM didn't notify, by Buzz's design.
Not run: backups and restores. Two servers for about 107 minutes cost about $0.42.

## Results, 2026-12-09: a confidential VM on Phala Cloud

Block's bundle ran unchanged on Phala's `tdx.medium` (2 vCPUs, 4 GB, dstack OS 0.6.7) with the two
add-on files. Invites, posts with a file, a DM, the file's download, a refusal for someone never invited,
the WebSocket and a full reboot all passed through Phala's gateway, on the test's own HTTP checks. HTTPS
ended inside the VM. The attestation verified against Intel's root, and the measured compose file matched
the local render byte for byte. Not run in this first test: `check-relay.sh` against the VM,
digest-pinned images, the CORS origins for Buzz 0.X, a private network, phone pairing and
notifications, backups and upgrades. The second run, above, covered all of them but backups.

## Results, 2026-11-24: the launch review

After the launch review's fixes to the skill, on the published `0.3.0` image at the digest in
SKILL.md. The owner approved the runs and their cost first. Both ran on DigitalOcean in sfo2,
driven from an Apple Silicon Mac with the `buzz` CLI from Buzz 1.0.6, and both were deleted after.
Run logs now stamp the time in UTC.

| Run | Result | Record |
| --- | --- | --- |
| Public VPS, a fresh install | **Passed**, 112 of 112 | [log](runs/2026-11-24-2224-vps-0.3.0.log) |
| Kubernetes, on one node, after kubernetes.md step 1 installed Traefik and cert-manager | **Passed**, 28 of 28 | [log](runs/2026-11-24-2236-k8s-0.3.0.log) |

Deleting the cluster with `doctl kubernetes cluster delete --dangerous` removed its node and its load
balancer, but left its four volumes, as kubernetes.md warns. They were then deleted by hand.

After each run, operations.md's audit-log query, on Compose and on Kubernetes, listed the relay's
newest entries (`event_created` and `media_uploaded`). On the VPS, `buzz moderation audit`, run with a key added as an admin,
listed a timeout given with `--reason`. The relay saved that reason as the public reason, although
the command's help calls it private.

On a local test relay with `BUZZ_ALLOW_NIP_OA_AUTH=false`, a new agent made in Buzz 1.0.6 couldn't
connect. Its turn ended in "Couldn't finish", and opening that showed "The community refused the
agent event: You must be a relay member to access this relay". Deleting the agent didn't finish
until the setting was back on. The setting and the agent were then put back as they were.

## Results, 2026-12-08: Buzz 1.0.14's words, from source

The stable feed went from Buzz 1.0.5 to 1.0.11, then to 1.0.14 on 2026-12-08. The release notes name
only a commit, so the site's text and the skill were checked against block/buzz-app's source at
v1.0.5, v1.0.11 and v1.0.14 and against relay 0.3.0's source, not on a Mac. A sweep listed every
interface string that 1.0.14 no longer has and found each one the guide still named. No setup was run
again, and Buzz wasn't opened.

Redrawn from 1.0.14's source: the first screen, the private-key page, the Buzz ID card, Membership's
tabs and the Invite tab's 30-day default. Then the window around the drawings: 1.0.14 has no dock, so
the header has the community button and the profile picture at its right, and one white sheet below
holds the sidebar's cards, Plugins, Solo, Favorites, Team and Direct messages, with a round New button
at the bottom. A plugin's page, such as Agents, keeps that sidebar. Agent setup now draws Environment
variables and Base instructions, and an agent's panel draws Auto-compact at. The frames were rendered
from a local build in a headless browser and checked by eye. Buzz itself wasn't opened.

## Results, 2026-11-23: Buzz 1.0.5's screens

The site's drawings of Buzz were checked against Buzz 1.0.5 on a Mac, screen by screen: Settings,
Agent setup with its harness rows and the Claude and Goose dialogs, the Agents page and an agent's
panel, Create agent, Manage plugins and Add a plugin, Mobile app for pairing, and Community admin's
Invite tab with its menus. The moderation console was turned on, with `BUZZ_ADMIN_HOST` and Caddy's
route as compose.md says, on a public relay at 0.3.0 that the skill set up on 2026-11-13 (since
deleted). As the owner, Settings, Moderation showed Reports, Communities and Staff, connected as
operator. No moderation action was run.

No setup was run again: each setup's last full run is in the 2026-11-12 results below, made with a
preview build equal to Buzz 1.0.0 plus later commits. The site's line under each setup's heading says
Buzz 1.0.5, the version these screens come from.

## Results, 2026-11-12: relay 0.3.0

The five runs prepared on 2026-11-11, on the published `ghcr.io/block/buzz:0.3.0`: source
`75d38b6c2d5f357348288ded8c15aba15f765ea5`, digest
`sha256:84f34c5b801192665b1a05939518d746f25184babf4d6e927d0de7e12e9c5674`. Every run required that
digest, and the Compose runs also that the pulled image names that commit. The owner approved the
runs and their cost first. All ran on DigitalOcean in sfo3, driven from an Apple Silicon Mac, for
about $0.39 in all. The skill still recommended `sha-744f394` while the first four ran, so each
was given the release, its digest and its commit explicitly. The private run came after the pin
moved and took all three from SKILL.md.

| Run | Result | Record |
| --- | --- | --- |
| Local | **Passed**, 55 of 55, on a Linux server | [log](runs/2026-11-12-1346-local-0.3.0.log) |
| Public VPS, a fresh install | **Passed**, 112 of 112 | [log](runs/2026-11-12-1344-vps-0.3.0.log) |
| The owner's checks on that server | **Passed**: Staff as owner, pairing with Codes match, two notifications on a locked iPhone | [record](runs/2026-11-12-1633-owner-checks-public-vps.md) |
| VPS, an upgrade from `sha-744f394` | **Passed**, 134 of 134 | [log](runs/2026-11-12-1343-vps-sha-744f394.log) |
| Private network | **Passed**, 55 of 55 | [log](runs/2026-11-12-1654-private-0.3.0.log) |
| Kubernetes | **Passed**, 28 of 28, on one node. The first try, on two nodes, **failed**: 11 passed, 17 failed | [log](runs/2026-11-12-1631-k8s-0.3.0.log), [first try](runs/2026-11-12-1354-k8s-0.3.0.log) |

What each run showed, and what it did not:

- **Local.** This Mac's ports 80 and 443 were in use, so `smoke-local.sh` ran over SSH on a fresh
  Ubuntu 24.04 x86 server with Docker Engine 29 and Compose 5.7.1. It is the first run of the
  `https://localhost` test on Linux. Docker Desktop on a Mac was not rerun on 0.3.0, and trusting
  the local authority and joining from Buzz are still checked by hand.
- **Public VPS.** A fresh install, a backup, losing the data, a restore onto a fresh checkout and a
  same-image upgrade. `check-relay.sh` passed every line from the operator's computer, and the
  partition audit said `ok`. New in this run: the bundle is checked out at the commit SKILL.md
  records, the image names that commit, the restore reads the commit from the backup's image, and
  compose.md step 8's notification line is run and the relay offers `buzz-push-v1`.
- **The owner's checks.** After the scripted run, the owner became the relay's owner with
  operations.md's steps, and compose.md's moderation console was turned on. He saw Reports,
  Feedback, Communities and Staff under Moderation, with himself listed under Staff. His iPhone
  asked for the six digits and paired with Codes match. Locked, it showed a DM and a mention from
  a test member, each with its text, and Block's gateway accepted both wakes. Not shown: that
  Reports, Feedback and Communities load their data.
- **Upgrade.** Installed on the old pin, backed up, restored, backed up again and upgraded the way
  operations.md says. The relay went from 0.2.1 to 0.3.0. Migrations 0084, 0085 and 0086 applied
  at start: 0086 took 243 ms on a database of 36 events, 2 channels and 3 members, and its index,
  `idx_events_media_edit_target`, is valid. No stored object went missing, a file from before read
  back intact, and the partition audit said `ok`. This is the small-database case only. It does
  not run Block's concurrent prebuild or show that 0086's time limits hold on a busy database.
- **Private network.** The server joined the tailnet with an auth key, and the relay answered over
  HTTPS at its tailnet name from this Mac, with members, files, the pairing service and the push
  offer checked there. Public ports 80, 443, 3000 and 5000 were closed. Not covered: a phone on
  Tailscale, which was last paired on 2026-10-05.
- **Kubernetes.** Chart 0.1.10 on DigitalOcean Kubernetes 1.36.5, with Traefik (chart 41.6.1,
  Traefik 3.7.13) and cert-manager 1.21.2. The test now runs kubernetes.md step 3's own values
  block, so both images are pinned by digest in the test exactly as in the steps. The relay ran
  at the pinned digest, the running pod's image ended with it (step 6's check, run for the first
  time), and the file store ran at its pinned digest. A same-image `helm upgrade` and a restart
  kept the messages and the file. Not covered, as before: an upgrade from the old pin, a complete
  restore, and phones.
- **Why the first Kubernetes try failed.** Two separate causes, neither of them the relay or the
  pins, which had already passed. First, DigitalOcean's new control plane dropped connections
  while Helm installed Traefik and cert-manager, the test's setup did not retry, and with no
  issuer there was no certificate: 13 checks. Second, the relay's restart hung on a two-node
  cluster: 4 checks. The chart starts the new relay pod before it stops the old one, the relay's
  volume attaches to one node at a time, and the new pod landed on the other node. Block's chart
  calls its quickstart "single-node" and says to turn that volume off for more nodes
  (`persistence.git.enabled: false`). kubernetes.md step 1 now says the quickstart is for one
  node; the setting for more nodes is not tested.

The Kubernetes run used this Mac's `kubectl` 1.30.5 against a 1.36.5 cluster, outside the one
minor version kubernetes.md asks for. kubectl warned and every command worked.

Still not covered by any run on 0.3.0: Docker Desktop on a Mac, a desktop join over the trusted
local certificate, importing a key file, Android, a populated or busy database through migration
0086, Kubernetes from the old pin, a complete Kubernetes restore, and Kubernetes on more than one
node.

Offline harness safety checks need no server, keys or Docker:

```bash
python3 tests/test_smoke_preflight.py
python3 tests/test_backup_commands.py
```

The preflight checks cover the image a driver will accept: its tag, its digest and, for a release,
its commit, and that every driver refuses before it contacts a server. They also run
kubernetes.md's values block with made-up values and check both digest pins, and they stub an
upgrade to check that a failed prerequisite changes nothing. The backup checks execute the
documented Kubernetes export block with stubbed commands. They cover failure handling, private
output permissions and refusal to overwrite an existing directory. They do not validate
Kubernetes, archive contents or an actual restore.

## Logs

Each script saves what it prints to `runs/<date>-<time>-<setup>-<version>.log`, after `lib/redact.py`
masks anything shaped like a secret. `NO_LOG=1` turns that off. Commit the log with the results.

Agent test runs go in `runs/` too. Claude Code deletes a session's transcripts after 30 days, so copy
them out first:

```bash
python3 tests/lib/export-runs.py ~/.claude/projects/<project>/<session-id>
```

[runs/README.md](runs/README.md) lists every run.

## Railway

No script here yet. The steps and operations were run against projects made with
`railway deploy -t buzz-relay-block`, by hand on 2026-09-30 and by script on 2026-10-01. The
deploy, the image update and the checks ran again on 2026-10-23.

## Results, 2026-10-23: Buzz 1.0

Buzz 1.0 (block/buzz-app) is the app the skill now describes. On one DigitalOcean droplet, rebuilt
between runs, and on an Apple Silicon Mac with Docker Desktop:

- An install on `sha-30873ba`, backed up and restored, then upgraded to `sha-e8781ca`: 119 of 119
  ([log](runs/2026-10-23-1154-vps-sha-30873ba.log)). Before the upgrade the relay had no channel
  labels (`nip-cl`), which Buzz 1.0's New chat needs; after it, the chat test passed. The
  partition audit said `degraded`, as block/buzz expects after an upgrade from an image before
  2026-10-20.
- A fresh install on `sha-e8781ca`, through a backup, a restore and an upgrade: 101 of 101, with
  the partition audit `ok` ([log](runs/2026-10-23-1202-vps-sha-e8781ca.log)).
- On both: the owner started a chat that named an agent; the agent, admitted through its owner's
  attestation, posted in it without being added as a member; its key alone, and an agent of a
  non-member, were refused. The updated check-relay.sh passed every line against the relay.
- The local test at `https://localhost` on the Mac: 52 of 52
  ([log](runs/2026-10-23-1208-local-sha-e8781ca.log)), removal included, then 51 of 51 left
  running for a person to join ([log](runs/2026-10-23-1210-local-sha-e8781ca.log)): Caddy's local
  authority, check-relay.sh with `CA_FILE`, the live connection with NIP-42, files, an invite link
  of the form `https://localhost/invite/<code>`, and a chat's label. macOS doesn't trust the
  authority until the user runs compose.md step 12's command; joining from Buzz 1.0 after that is
  checked by hand.
- On the Mac's first try, Docker Desktop's credential helper (`docker-credential-desktop get`)
  hung and stopped every image pull; the public images pulled without it (`DOCKER_CONFIG` set to
  an empty folder), and the skill's troubleshooting now says so.
- Railway, later that day from the Railway CLI: Block's template still deploys, though Railway
  listed it as degraded. Every railway.md check passed. On the template's `sha-788b3c0`,
  check-relay.sh failed only channel labels (`nip-cl`); after the image update to `sha-9e8c9fc`,
  it passed every line ([record](runs/2026-10-23-1425-railway-template-check.md)). It cost $0.0002,
  and the project was deleted.

## Results, 2026-10-12: Silo in place of MinIO

Block's Compose bundle stores uploaded files with Silo instead of MinIO from 2026-10-07 on
(block/buzz#8023), under MinIO's service, container and volume names. On one DigitalOcean
droplet, rebuilt between runs:

- A fresh install on `sha-30873ba`: 91 of 91, through a backup, a restore and an upgrade
  ([log](runs/2026-10-12-1630-vps-sha-30873ba.log)).
- An install on `sha-9c6fa14` (MinIO), backed up and restored, then backed up again and upgraded
  to `sha-30873ba` the way operations.md says: 108 of 108. Silo took over the MinIO volume in
  place: no stored object went missing, a file uploaded before read back intact through the store
  and through the relay, and a new upload worked. The members, the relay's identity and the
  community survived. By hand after it, going back worked: the pre-upgrade backup restored with
  the bundle moved back to `sha-9c6fa14` ([log](runs/2026-10-12-1636-vps-sha-9c6fa14.log)).
- Invite links, on both tags: the owner made one through the relay's invite API (what Buzz
  Desktop's Settings, Invites calls), a plain member got 403, and a new identity joined with it
  and posted.
- Changing `RELAY_OWNER_PUBKEY` and restarting made the new key the owner and the old owner an
  admin, who could then be removed; the current owner can't be
  ([log](runs/2026-10-12-1614-vps-sha-30873ba.log)).
- The first tries, also in [runs/](runs/README.md), passed 90 of 91 and 107 of 108: each failed one
  check of the test's own, since fixed.

## Results, 2026-10-05

Phone pairing, which the skill now adds to the compose bundle (block/buzz#7721):

- VPS: 85 of 85. Installed on `sha-d1b7da4`, then backed up, restored and upgraded to `sha-8746bfe`,
  with the pairing service checked after each.
- Private network: 52 of 52 on `sha-8746bfe`, the pairing service served by `tailscale serve`.
- An iPhone with the App Store app paired from Buzz Desktop on both relays and posted; the pairing
  service logged both pairings. The private one went over Tailscale, so block/buzz#4198 doesn't
  stop Tailscale names.

Logs: [runs/2026-10-05-1043-vps-sha-d1b7da4.log](runs/2026-10-05-1043-vps-sha-d1b7da4.log) and
[runs/2026-10-05-1043-private-sha-8746bfe.log](runs/2026-10-05-1043-private-sha-8746bfe.log).

## Results, 2026-10-06: a brand-new user

A fresh Claude Code session with the skill from `npx skills add … -g`, given the site's VPS prompt:
a DigitalOcean server with a non-root user (passwordless sudo, the owner's own key, connected once
by hand), and a real subdomain whose domain also has a wildcard record. Installed in 7 minutes and
passed every check on the server. From the owner's computer, the check failed until the
wildcard's cached address expired; check-relay.sh now takes `RESOLVE_IP` to check the server
directly ([record](runs/2026-10-06-0940-newcomer-digitalocean-real-domain.md)).

## Results, 2026-10-05: phone pairing on Kubernetes and Railway

- Kubernetes: 23 of 23 with the chart's pairing service turned on and a second ingress sending
  `/pair` to it ([log](runs/2026-10-05-1308-k8s-sha-fd885b5.log)).
- Railway: check-relay.sh passed with the pairing service as its own service and name
  ([record](runs/2026-10-05-1250-railway-pairing.md)). Its start command had to be set in the
  dashboard or Railway's API: the CLI's `environment edit` changed nothing.
- An iPhone with the App Store app then paired from Buzz Desktop and posted on both relays; each
  pairing service logged the pairing.
- Kubernetes on a private network: not covered yet.

## Results, 2026-10-05: other agents

The skill installed with `npx skills add Beige-Coffee/buzz-selfhost --skill self-host-buzz`, then
the same request to two agents that aren't Claude: set up a public relay for a team using Desktop
and phones, then add a teammate.

- Codex (GPT-5.6 Sol, medium reasoning): both requests, every check passed, in about 4 minutes.
- Goose (Gemini 3.8 Flash through OpenRouter): the install passed every check in under 4 minutes;
  it stopped before the second request and finished it when told to continue. About $0.17.

Both picked up the installed skill without being given its path, followed it, and set up phone
pairing. Their reports are in
[runs/](runs/README.md).

Then a private relay on Tailscale, same two requests:

- Codex: passed in about 10 minutes. Long steps outlived its 30-second command tool, so the skill
  now says to wait for them, and check-relay.sh finishes within 30 seconds.
- Goose with DeepSeek V4 Pro: passed in one go, in 8 minutes, for about $0.23.
- Goose with Gemini 3.8 Flash stopped after each step, so it isn't a good pick for this skill.
  Given an empty server address by a runner bug, it used the cloud token on disk and changed a
  firewall without asking; the skill now says to ask instead. Codex, given the same, stopped and
  asked.

## Results, 2026-10-01

Scripted, on relay `sha-bd0896f` unless noted:

- VPS: 54 of 54. Then 66 of 66 on `sha-83aab8c` with a real upgrade to `sha-16839a0`: messages,
  the file, members, the relay's identity and the community survived it.
- Local test: 24 of 24 on Linux, 9 of 9 on an Apple Silicon Mac with Docker Desktop.
- Private network: 40 of 40.
- Kubernetes: 21 of 21 on DigitalOcean Kubernetes, chart 0.1.10, Traefik and cert-manager.
- Kubernetes on a private network: 17 of 17, with Tailscale's operator 1.102 as the ingress, no
  load balancer, and every check run from a Mac over the tailnet.
- Railway: 10 of 10, backup and restore 5 of 5, members over Railway SSH 4 of 4.

The skill, cold: an agent given only the skill folder, on `sha-83aab8c` or newer.

- Public VPS twice (about 7 minutes each), Kubernetes (5), Kubernetes on a private network (6),
  local on a Mac (5), private network (9), and back up then upgrade a running relay (4). All
  passed; each run's notes went into the skill.
- Railway (4), once a deleted project made room under the account's service cap.

Buzz Desktop on macOS joined and posted on seven of these relays: two public VPS, the private
network, Kubernetes public and private, Railway and the local Mac.

Not yet tested: a custom domain on Railway, the chart's production profile, and port forwarding
on a home router.

Final pass on the finished text, the same evening, on `sha-d1b7da4`: an agent given only the
skill passed every setup again. A public VPS installed on `sha-83aab8c`, then was backed up and
upgraded (8 minutes); a private network, with the skill's auth-key command as written; Kubernetes
public (5) and private (4); local on a Mac (5); Railway (6), including adding a member over
Railway SSH once the user had confirmed its host key in a terminal. That member then posted, and
a stranger was refused.

## Results, 2026-09-30

- VPS: 54 of 54 on DigitalOcean droplets, relay `sha-53a1210`.
- The skill: four cold installs by an agent given only `SKILL.md`: two on a public server, one
  private, one on Kubernetes. Each found gaps, all since fixed, and each relay passed my checks.
- Practice: 23 of 23 on Linux. Docker Desktop on a Mac is not yet tested.
- Private network: 41 of 41, member checks over the tailnet from a Mac.
- Kubernetes: 21 of 21 on DigitalOcean Kubernetes 1.36, chart 0.1.10, Traefik and cert-manager.
- Railway: deploy, image update, members over `railway ssh`, backup, restore and upgrade.
  The custom-domain step is not yet tested.
- Buzz Desktop: joined the private (Tailscale) relay and posted, on macOS. Not yet tried on the
  other paths.
