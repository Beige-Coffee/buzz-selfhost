# A confidential VM on Phala Cloud

Block's compose bundle, unchanged, in a confidential VM on Phala Cloud: an Intel TDX server whose
chip encrypts its memory, and whose disk unlocks only after the server proves to Phala's key
service what it runs (dstack). Add-on files from this skill turn Block's `compose.yml` into the one
file Phala runs: `assets/phala.yml`, plus `assets/phala-https.yml` for a server on the user's own
domain (`public`) or `assets/phala-private.yml` for their Tailscale network only (`private`). That
file holds every setting except the passwords, which go to Phala encrypted, so the chip's report
covers everything that runs. HTTPS ends inside the VM, with a certificate the VM gets for itself.
Phones pair and get notifications on both. Tested on 2026-12-09, both ways at once: Phala's
`tdx.medium` (2 vCPUs, 4 GB, x86), dstack OS 0.6.7 and Phala's CLI 1.3.1, with a restart each and
two updates in place.

Before step 1, tell the user what this setup doesn't do yet, and go on only if they agree:

- **No way in.** Phala's production servers have no SSH, and this setup keeps the logs off,
  because turning them on publishes them. When something breaks, there's little to look at.
- **No backups.** Nothing here copies the data out. Deleting the server deletes the community, and
  an upgrade can't be undone.
- **Invite links only.** With no shell, nobody can add an npub on the server.
- **Trust.** The user trusts Intel's chip and Phala's key service instead of the hosting company.
  It isn't built to stop someone with physical access to the server: in 2025, researchers pulled
  keys out of these chips with a device on the server's memory (TEE.fail).
- **Phala's 2026 breaches.** Attackers got into Phala's systems twice in 2026. In November they
  stole an old master key of its key service, which Phala replaced on November 6
  (https://phala.com/posts/phala-november-detailed-incident-report). AWS is the other cloud this
  skill covers ([confidential-vm-aws.md](confidential-vm-aws.md)).
- **Cost.** About $0.12 an hour, billed by the minute, so about $87 a month, until the server is
  deleted.
- **A private network (`private`).** Every device that uses Buzz needs Tailscale, phones included,
  and the server's Tailscale name is the community's address for good.

Commands run on the user's computer (macOS or Linux), from `~/buzz-phala/deploy/compose` after
step 2. They need git, python3, Node.js (`npx` runs Phala's CLI) and Docker's `compose` command,
which combines the files without starting anything: Docker Desktop on a Mac doesn't need to be
running. On a private network, this computer must be on the user's tailnet too. This setup runs
the image SKILL.md section 2 recommends, pinned by its digest. If `DIGEST` is unset because the
user chose the newest image, stop and tell them.

1. **Phala account.** Ask the user to make an account at https://cloud.phala.com and set up
   billing there. Then sign this computer in: the command opens the browser, where the user signs
   in themselves.
   ```bash
   npx -y phala@1.3.1 login
   ```
   Check: `npx -y phala@1.3.1 whoami` prints the user's account, not an error.
2. **The bundle**, at the commit the image was built from, plus the three add-ons. It goes in its
   own folder, so a local test in `~/buzz` stays apart.
   ```bash
   git clone https://github.com/block/buzz.git ~/buzz-phala
   cd ~/buzz-phala && git checkout -q $COMMIT && cd deploy/compose
   cp $SKILL/assets/phala.yml $SKILL/assets/phala-https.yml $SKILL/assets/phala-private.yml .
   ```
   Check: `git rev-parse HEAD` → `$COMMIT`, and `ls` shows `compose.yml`, `phala.yml`,
   `phala-https.yml` and `phala-private.yml` among others.
3. **Name, owner and image (`public`).** Confirm `$DOMAIN` with the user first: it can't change
   later (SKILL.md rule 4).
   ```bash
   sed -i.bak -e "s/buzz\.example\.com/$DOMAIN/g" -e "s/CHANGE_ME_OWNER_PUBKEY_HEX/$OWNER_HEX/" \
     -e "s|CHANGE_ME_RELAY_IMAGE|ghcr.io/block/buzz:$TAG@$DIGEST|" phala.yml
   sed -i.bak "s/buzz\.example\.com/$DOMAIN/g" phala-https.yml && rm phala.yml.bak phala-https.yml.bak
   ```
   Check: `grep -c "$DOMAIN" phala.yml phala-https.yml` → `phala.yml:5` and `phala-https.yml:1`,
   `grep -cE '^      RELAY_OWNER_PUBKEY: [0-9a-f]{64}$' phala.yml` → `1` (an unset `OWNER_HEX`
   would write an empty owner),
   `grep -cE '^    image: ghcr\.io/block/buzz:[^@]+@sha256:[0-9a-f]{64}$' phala.yml` → `2` (the
   relay and the pairing service), and `grep -c CHANGE_ME phala.yml phala-https.yml` → `0` for
   both (grep exits 1 here).
3P. **Name, owner and image (`private`, instead of step 3).** This computer must be on the
   tailnet:
   ```bash
   tailscale status --json | python3 -c 'import json,sys,socket; s=json.load(sys.stdin); me=s["Self"]["DNSName"].rstrip("."); print(s["MagicDNSSuffix"], me, socket.gethostbyname(me))'
   ```
   On a Mac without the CLI on its path, use `/Applications/Tailscale.app/Contents/MacOS/Tailscale`.
   It prints the tailnet's part of the name, then this computer's own name and address. The
   address shows this computer uses Tailscale's DNS, so the next check means something; an error
   means it doesn't, so fix that first. The user picks the first part, such as `buzz`. Set `DOMAIN`
   to both, like `buzz.tail1234.ts.net`, and have the user confirm the whole URL, `wss://$DOMAIN`:
   it's permanent, and renaming the tailnet later changes it too. Check that it's free:
   `python3 -c "import socket; print(socket.gethostbyname('$DOMAIN'))"` must fail. If it prints an
   address, another machine has the name: Tailscale would call the server `<name>-1` while the
   community's URL led to that machine. Pick another name.
   ```bash
   sed -i.bak -e "s/buzz\.example\.com/$DOMAIN/g" -e "s/CHANGE_ME_OWNER_PUBKEY_HEX/$OWNER_HEX/" \
     -e "s|CHANGE_ME_RELAY_IMAGE|ghcr.io/block/buzz:$TAG@$DIGEST|" phala.yml
   sed -i.bak "s/^      TS_HOSTNAME: buzz\$/      TS_HOSTNAME: $(echo $DOMAIN | cut -d. -f1)/" phala-private.yml
   rm phala.yml.bak phala-private.yml.bak
   ```
   Check: `grep -c "$DOMAIN" phala.yml` → `5`, `grep 'TS_HOSTNAME:' phala-private.yml` → the first
   part of `$DOMAIN`, `grep -cE '^      RELAY_OWNER_PUBKEY: [0-9a-f]{64}$' phala.yml` → `1`,
   `grep -cE '^    image: ghcr\.io/block/buzz:[^@]+@sha256:[0-9a-f]{64}$' phala.yml` → `2` (the
   relay and the pairing service), and `grep -c CHANGE_ME phala.yml phala-private.yml` → `0` for
   both (grep exits 1 here).
4. **Passwords and relay key**, written into a private file without printing them. They must
   never change after the first start.
   ```bash
   : > secrets.env && chmod 600 secrets.env
   { for v in POSTGRES_PASSWORD REDIS_PASSWORD BUZZ_S3_SECRET_KEY; do echo "$v=$(openssl rand -hex 24)"; done
     echo "BUZZ_S3_ACCESS_KEY=$(openssl rand -hex 12)"
     for v in BUZZ_RELAY_PRIVATE_KEY BUZZ_GIT_HOOK_HMAC_SECRET; do echo "$v=$(openssl rand -hex 32)"; done
   } > secrets.env
   ```
   Check: `cut -d= -f1 secrets.env` shows the six names, `grep -cE '^[A-Z0-9_]+=[0-9a-f]{24,64}$' secrets.env`
   → `6`, `grep '^BUZZ_RELAY_PRIVATE_KEY=' secrets.env | cut -d= -f2 | tr -d '\n' | wc -c | tr -d ' '`
   → `64`, and `ls -l secrets.env` starts with `-rw-------`. Then tell the user to copy the relay
   key into a password manager two maintainers can open, by running this in a terminal window of
   its own, not in the conversation:
   `grep '^BUZZ_RELAY_PRIVATE_KEY=' ~/buzz-phala/deploy/compose/secrets.env | cut -d= -f2`.
   Keep `secrets.env`: it's the only copy of the passwords outside the server. Never commit it,
   and never replace the relay key (compose.md step 6 says why).
4P. **Tailscale key (`private`).** The user does these in the Tailscale admin console (they change
   the account, so ask):
   - DNS: Enable HTTPS, if it's off. It lists the server's name in public certificate logs.
   - Access controls, in `tagOwners`: `"tag:buzz": ["autogroup:admin"]`. Unless the policy
     already allows everything, a grant: `{"src": ["autogroup:member"], "dst": ["tag:buzz"], "ip": ["tcp:443"]}`,
     adding to `src` any tag the user's own devices carry (a tagged device doesn't count as a
     member).
   - Settings, Keys, Generate auth key: Reusable, with the tag `tag:buzz`, which turns off the
     server's key expiry. Not ephemeral: an ephemeral machine is removed when it goes offline,
     name and all. Pre-approved, if the tailnet requires device approval.

   Then the user adds the key to `secrets.env` in a terminal window of their own, not in the
   conversation. The command waits, and shows nothing while they paste the key and press Return:
   ```bash
   read -rs K && printf 'TS_AUTHKEY=%s\n' "$K" >> ~/buzz-phala/deploy/compose/secrets.env && unset K
   ```
   Check: `cut -d= -f1 secrets.env | tail -1` → `TS_AUTHKEY`, and
   `grep -cE '^TS_AUTHKEY=tskey-auth-[A-Za-z0-9-]+$' secrets.env` → `1`. The server uses the key
   when it first joins. A restart or an update keeps it signed in.
5. **One file for Phala (`public`).** `-p buzz-phala` matters: `config` writes the project name
   into the volume and network names, and Block's own name would match a local test's volumes.
   Nothing is filled in (`--no-interpolate`), so the file holds no secret.
   ```bash
   docker compose -p buzz-phala -f compose.yml -f phala.yml -f phala-https.yml config --no-interpolate > docker-compose.yml
   ```
   Check: `grep -cE 'buzz-prod|example\.com|CHANGE_ME' docker-compose.yml` → `0` (grep exits 1
   here), `grep -c "$DOMAIN" docker-compose.yml` → `6`, `grep -c 'published:' docker-compose.yml`
   → `1` (port 443, the only way in), every image is pinned:
   `grep -E '^ +image:' docker-compose.yml | grep -vc '@sha256:'` → `0` (grep exits 1 here), and
   `grep -oE '\$\{[A-Z0-9_]+' docker-compose.yml | cut -c3- | sort -u | tr '\n' ' '` →
   `BUZZ_GIT_CONFORMANCE_PROBE BUZZ_GIT_HOOK_HMAC_SECRET BUZZ_RELAY_PRIVATE_KEY BUZZ_S3_ACCESS_KEY BUZZ_S3_BUCKET BUZZ_S3_SECRET_KEY DSTACK_GATEWAY_DOMAIN POSTGRES_DB POSTGRES_PASSWORD POSTGRES_USER REDIS_PASSWORD`:
   the six passwords, four names with defaults in Block's file, and the gateway's name, which
   Phala sets. Anyone with Block's `compose.yml` at `$COMMIT` and the add-ons can rebuild this
   file and compare it with the one the server's report covers.
5P. **One file for Phala (`private`, instead of step 5).** `-p buzz-phala` matters: `config`
   writes the project name into the volume and network names, and Block's own name would match a
   local test's volumes. Nothing is filled in (`--no-interpolate`), so the file holds no secret.
   ```bash
   docker compose -p buzz-phala -f compose.yml -f phala.yml -f phala-private.yml config --no-interpolate > docker-compose.yml
   ```
   Check: `grep -cE 'buzz-prod|example\.com|CHANGE_ME' docker-compose.yml` → `0` (grep exits 1
   here), `grep -c "$DOMAIN" docker-compose.yml` → `5`, `grep -c 'published:' docker-compose.yml`
   → `0` (nothing listens on Phala's gateway; grep exits 1 here), every image is pinned:
   `grep -E '^ +image:' docker-compose.yml | grep -vc '@sha256:'` → `0` (grep exits 1 here), and
   `grep -oE '\$\{[A-Z0-9_]+' docker-compose.yml | cut -c3- | sort -u | tr '\n' ' '` →
   `BUZZ_GIT_CONFORMANCE_PROBE BUZZ_GIT_HOOK_HMAC_SECRET BUZZ_RELAY_PRIVATE_KEY BUZZ_S3_ACCESS_KEY BUZZ_S3_BUCKET BUZZ_S3_SECRET_KEY POSTGRES_DB POSTGRES_PASSWORD POSTGRES_USER REDIS_PASSWORD TS_AUTHKEY TS_CERT_DOMAIN`:
   the six passwords and the Tailscale key, four names with defaults in Block's file, and
   `TS_CERT_DOMAIN`, which Tailscale fills in itself. Anyone with Block's `compose.yml` at
   `$COMMIT` and the add-ons can rebuild this file and compare it with the one the server's report
   covers.
6. **The server.** Ask the user first: from here it costs about $0.12 an hour until the server is
   deleted. The CLI encrypts the values in `secrets.env` for the server, and only their names can
   be set from outside it. Logs and system information stay private. The report stays public
   (`--public-tcbinfo`), so anyone can check what the server runs: without it, nobody can tie the
   report to this file, the user included. The file holds no secret, but it shows the server's
   name and the owner's key.
   ```bash
   npx -y phala@1.3.1 deploy -c docker-compose.yml -n buzz -e secrets.env -t tdx.medium --disk-size 20G \
     --kms phala --no-public-logs --no-public-sysinfo --public-tcbinfo --wait
   ```
   It runs in about 75 seconds. Check:
   `npx -y phala@1.3.1 cvms get buzz --json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["status"], d["instance_id"], d["gateway"]["base_domain"])'`
   → `running`, then the server's instance ID (40 hex characters) and the gateway's domain, which
   step 7 needs.
7. **DNS (`public`).** As soon as step 6 prints the instance ID, ask the user to add two records
   where the domain's DNS is managed. At Cloudflare, both are "DNS only".
   - A CNAME whose name is the part of `$DOMAIN` before the domain (`buzz` for
     `buzz.example.org`), pointing at `gateway.` followed by the gateway's domain from step 6.
   - A TXT record named `_dstack-app-address.` followed by that same part, holding the instance ID
     followed by `:443`.

   Check: `dig +short CNAME $DOMAIN` → `gateway.` and the gateway's domain, with a final dot, and
   `dig +short TXT _dstack-app-address.$DOMAIN` → the instance ID and `:443`, in quotes. The server
   first looks for the records about a minute after it starts, and gets its certificate within
   about two minutes of finding them. SKILL.md section 3's check waits for it. If it looked before
   the records existed, DNS resolvers remember the miss for a while (30 minutes at Cloudflare), and
   the server waits longer after each try. If HTTPS isn't up 30 minutes after the records went in,
   restart the server once: `npx -y phala@1.3.1 cvms restart buzz`. In testing, the certificate
   came about 40 seconds after the restart. A restart keeps the data and the instance ID. A new
   server gets a new instance ID, and the TXT record has to change with it.
7P. **The Tailscale name (`private`, instead of step 7).** The server joins the tailnet as it
   starts, with the tag from step 4P. Check from this computer:
   `python3 -c "import socket; print(socket.gethostbyname('$DOMAIN'))"` → the server's Tailscale
   address, starting `100.`. Then check that Phala's own name for the server refuses:
   ```bash
   curl -s -m 10 -o /dev/null -w '%{http_code}\n' "https://$(npx -y phala@1.3.1 cvms get buzz --json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["app_id"] + "-443." + d["gateway"]["base_domain"])')/"
   ```
   → `000`: nothing answers on Phala's gateway. SKILL.md section 3's check runs from this
   computer, and from any device on the tailnet. If other devices time out while this computer
   gets through, the tailnet's access policy blocks them: the grant from step 4P.

**Phones.** Members pair from Buzz on a computer, as [mobile.md](mobile.md) says. Pairing adds
the community that's open in the desktop app, so switch to this one first. To test notifications,
use mobile.md's locked-phone test, with a direct message in a conversation the phone already has.
On a private network, the phone needs Tailscale on.

**Logs.** With logs off, Phala shows them to nobody, the user included. To look inside for a
while, ask the user first: the logs are public while they're on, and they can show members' public
keys and the addresses they connect from. Update the server as operations.md's Confidential VM
upgrade does, with `--public-logs` in place of `--no-public-logs`, and read one container at a
time: `npx -y phala@1.3.1 cvms logs buzz --container buzz-phala-relay-1 --tail 200`. Then update it
again with `--no-public-logs`. Each update takes about 90 seconds, and members reconnect.

**Running it.** Members join with invite links from the Buzz app (SKILL.md section 4). Upgrades
are in [operations.md](operations.md), under Confidential VM. Backups and restores aren't covered
on a confidential VM yet. `phala cvms delete` deletes the server and the community with it: never
run it without the user's explicit OK.
