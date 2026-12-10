# A confidential VM on AWS

Block's compose bundle, unchanged, on an EC2 server with AMD SEV-SNP: the chip encrypts the
server's memory, so AWS can't read it. Buzz's data goes on a second disk that the server encrypts
with a key from the user's computer (`scripts/buzz-disk.sh`), so AWS's copy of that disk is
unreadable too. Before the key goes in, this computer checks a report signed by the chip
(`scripts/verify-snp.py`). After those steps, the setup is [compose.md](compose.md), run as root.
Tested on 2026-12-09, `public` and `private` at once: `m6a.large` in us-east-2, Ubuntu 24.04,
compose.md's full public and private tests, two reboots, a stop and start, an upgrade, a backup,
wipe and restore, and notifications on a locked iPhone.

Before step A1, tell the user what this setup asks of them, and go on only if they agree:

- **An unlock after every restart.** The disk key stays on this computer. After a restart,
  including AWS's maintenance, Buzz stays down until step A6 sends the key again.
- **The proof's limit.** On EC2, the chip's report covers the firmware AWS starts the server with,
  not its disk. AWS could change the boot disk to catch the key at the next unlock. Checking the
  report first catches a firmware change, not that.
- **Trust.** The user trusts AMD's chip and AWS instead of a hosting company that can read
  everything. It isn't built to stop someone with physical access to the server: in 2025,
  researchers pulled keys out of these chips with a device on the server's memory (TEE.fail).
- **The disk key.** It exists only on this computer and in the user's password manager. Lose both
  and the community is gone.
- **Where.** SEV-SNP runs in us-east-2 (Ohio) and eu-west-1 (Ireland), on `m6a`, `c6a` and `r6a`
  servers, and only turns on when the server is created.
- **Cost.** An `m6a.large` (2 vCPUs, 8 GB) costs $0.0864 an hour in us-east-2, plus 10% for
  SEV-SNP. With two 20 GB disks and a public address, that's about $76 a month.
- **A private network (`private`).** Every device that uses Buzz needs Tailscale, phones included,
  and the server's Tailscale name is the community's address for good.

Commands in steps A1 to A6 run on the user's computer (macOS or Linux) with the AWS CLI version
2.32 or later and python3. Everything for this server goes in `~/buzz-aws`, which only the user can
read: the SSH key, the disk key, the chip's reports and `server.env`, where step A2 writes the
server's IDs as it makes them. Step A1 ends with the lines that read them back, which every later
step's commands need in a new shell.

A1. **AWS account.** Ask the user to make an AWS account on a paid plan (the free plan doesn't offer
   these servers), then to sign this computer in themselves: the command opens the browser.
   ```bash
   aws login --profile buzz --region us-east-2
   ```
   Then, in this shell and in every new one for the steps below:
   ```bash
   W=~/buzz-aws; export AWS_PROFILE=buzz AWS_REGION=us-east-2 AWS_PAGER=
   [ -f "$W/server.env" ] && . "$W/server.env"
   SSHO=(-i "$W/ssh-key" -o UserKnownHostsFile="$W/known_hosts" -o StrictHostKeyChecking=accept-new -o BatchMode=yes)
   ```
   Use `eu-west-1` instead of `us-east-2`, here and in the sign-in, if the user picked Ireland.
   Check: `aws sts get-caller-identity --query Arn --output text` prints an ARN, and
   `aws ec2 describe-instance-types --filters Name=processor-info.supported-features,Values=amd-sev-snp --query 'InstanceTypes[].InstanceType' --output text`
   lists `m6a.large`. Never print the account ID in a message: it's in the ARN.
A2. **The server.** Ask first: it costs money until it's deleted. A key pair made here, a security
   group that lets in SSH from this computer only, and the server with SEV-SNP on and a second
   20 GB disk for Buzz's data:
   ```bash
   mkdir -p "$W" && chmod 700 "$W"
   ssh-keygen -q -t ed25519 -N '' -C buzz-aws -f "$W/ssh-key"
   aws ec2 import-key-pair --key-name buzz-aws --public-key-material "fileb://$W/ssh-key.pub" > /dev/null
   MYIP=$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')
   VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
   SG=$(aws ec2 create-security-group --group-name buzz-aws --vpc-id "$VPC" --description "Buzz relay" --query GroupId --output text)
   echo "SG=$SG" >> "$W/server.env"
   aws ec2 authorize-security-group-ingress --group-id "$SG" \
     --ip-permissions "IpProtocol=tcp,FromPort=22,ToPort=22,IpRanges=[{CidrIp=$MYIP/32}]" > /dev/null
   AMI=$(aws ssm get-parameter --query Parameter.Value --output text \
     --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id)
   IID=$(aws ec2 run-instances --image-id "$AMI" --instance-type m6a.large \
     --cpu-options AmdSevSnp=enabled --key-name buzz-aws --security-group-ids "$SG" \
     --metadata-options HttpTokens=required,HttpEndpoint=enabled \
     --block-device-mappings \
       'DeviceName=/dev/sda1,Ebs={VolumeSize=20,VolumeType=gp3,DeleteOnTermination=true}' \
       'DeviceName=/dev/sdf,Ebs={VolumeSize=20,VolumeType=gp3,DeleteOnTermination=true}' \
     --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=buzz}]' 'ResourceType=volume,Tags=[{Key=Name,Value=buzz}]' \
     --query 'Instances[0].InstanceId' --output text)
   echo "IID=$IID" >> "$W/server.env"
   aws ec2 wait instance-running --instance-ids "$IID"
   ```
   In `public` mode, open ports 80 and 443 to everyone and give the server an Elastic IP, which
   stays the same through a stop and start:
   ```bash
   for port in 80 443; do
     aws ec2 authorize-security-group-ingress --group-id "$SG" --ip-permissions \
       "IpProtocol=tcp,FromPort=$port,ToPort=$port,IpRanges=[{CidrIp=0.0.0.0/0}],Ipv6Ranges=[{CidrIpv6=::/0}]" > /dev/null
   done
   ALLOC=$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)
   echo "ALLOC=$ALLOC" >> "$W/server.env"
   aws ec2 associate-address --instance-id "$IID" --allocation-id "$ALLOC" > /dev/null
   ```
   Then the server's address and its data disk:
   ```bash
   IP=$(aws ec2 describe-instances --instance-ids "$IID" --query 'Reservations[0].Instances[0].PublicIpAddress' --output text)
   VOL=$(aws ec2 describe-instances --instance-ids "$IID" --output text \
     --query "Reservations[0].Instances[0].BlockDeviceMappings[?DeviceName=='/dev/sdf'].Ebs.VolumeId")
   printf 'IP=%s\nVOL=%s\n' "$IP" "$VOL" >> "$W/server.env"
   ```
   Check: `aws ec2 describe-instances --instance-ids "$IID" --query 'Reservations[0].Instances[0].CpuOptions.AmdSevSnp' --output text`
   → `enabled`. In `public` mode, give the user `$IP` for the domain's A record now: compose.md
   step 2 checks it.
A3. **Prepare the server.** It logs in as `ubuntu` the first time. `buzz-disk prepare` checks that
   SEV-SNP is active, removes AWS's management agent, lets root log in with the same key, and
   makes containerd, Docker and Tailscale start only while their folders are on the encrypted disk:
   ```bash
   for i in $(seq 30); do ssh "${SSHO[@]}" ubuntu@$IP true 2> /dev/null && break; sleep 5; done
   ssh "${SSHO[@]}" ubuntu@$IP 'cloud-init status --wait > /dev/null; sudo install -m 755 /dev/stdin /usr/local/sbin/buzz-disk' \
     < $SKILL/scripts/buzz-disk.sh
   ssh "${SSHO[@]}" ubuntu@$IP 'sudo buzz-disk prepare'
   ```
   Check: three lines that start with `PASS`, the first naming SEV-SNP. From here on, every
   command on the server runs as root: `ssh "${SSHO[@]}" root@$IP`.
A4. **Check the proof.** This computer makes a random value, the chip signs a report that carries
   it, and `verify-snp.py` checks the report here against AMD's keys:
   ```bash
   mkdir -p "$W/proof" && head -c 64 /dev/urandom > "$W/proof/nonce.bin"
   [ -f "$W/snpguest" ] || curl -fsSL -o "$W/snpguest" https://github.com/virtee/snpguest/releases/download/v0.11.0/snpguest
   echo "51b4d3eafd4f5a68bc3b2dc2fb858253b37790ea691b927266bde5ebfdc2a9a8  $W/snpguest" | shasum -a 256 -c
   ssh "${SSHO[@]}" root@$IP 'install -m 755 /dev/stdin /usr/local/bin/snpguest' < "$W/snpguest"
   ssh "${SSHO[@]}" root@$IP 'modprobe sev-guest 2> /dev/null; rm -rf /run/proof && mkdir -p /run/proof &&
     cat > /run/proof/request.bin && cd /run/proof && snpguest report report.bin request.bin > /dev/null &&
     snpguest certificates PEM . > /dev/null && tar cf - report.bin vlek.pem' < "$W/proof/nonce.bin" | tar xf - -C "$W/proof"
   [ -x "$W/venv/bin/python" ] || { python3 -m venv "$W/venv" && "$W/venv/bin/pip" install -q cryptography; }
   "$W/venv/bin/python" -I $SKILL/scripts/verify-snp.py "$W/proof/report.bin" "$W/proof/vlek.pem" "$W/proof/nonce.bin" \
     7a89cceaaba0bbdddc4f775acca3ef15d1f9bf8abccdc6115cfad7fb8eae113df3ee0bb50efa34db9c53ae065b1dc766
   ```
   Check: the last line is `RESULT    PASS`. The value at the end is the measurement of AWS's
   firmware release 20260814 for a server with 2 vCPUs. If every line passes except the
   measurement, AWS may have moved to newer firmware. Measure AWS's newest release from
   https://github.com/aws/uefi/releases, and go on only if it matches. Pass `--vcpus` with the
   server's own count for a bigger size:
   ```bash
   "$W/venv/bin/pip" install -q sev-snp-measure
   curl -fsSL -o "$W/ovmf_img.fd" https://github.com/aws/uefi/releases/download/<release>/ovmf_img.fd
   "$W/venv/bin/sev-snp-measure" --mode snp --vcpus 2 --vmm-type ec2 --ovmf "$W/ovmf_img.fd"
   ```
   If nothing matches, stop and tell the user: never send the disk key to a server whose report
   fails.
A5. **Encrypt the data disk.** This computer makes the key, and the server reads it from SSH into
   memory. It's never written to the server's disks. The server formats the second disk with LUKS,
   moves `/root` onto it, and mounts `/root`, `/var/lib/docker`, `/var/lib/containerd` and
   `/var/lib/tailscale` from it:
   ```bash
   [ -f "$W/disk-key" ] || (umask 077 && head -c 64 /dev/urandom > "$W/disk-key")
   ssh "${SSHO[@]}" root@$IP "buzz-disk encrypt $VOL" < "$W/disk-key"
   ```
   Check: `ssh "${SSHO[@]}" root@$IP buzz-disk status` shows `open yes` and all four folders as
   `encrypted`. Then ask the user to save the key in their password manager: they run
   `base64 < ~/buzz-aws/disk-key` in their own terminal and save the line it prints. Never print
   it yourself. To put it back on a new computer: `base64 -d > ~/buzz-aws/disk-key`, then paste
   the line and press Control-D.

   Now follow [compose.md](compose.md) from step 1 on this server, as root, in `server` mode for
   `public` and in `private` mode for `private`. Its steps put the bundle, `.env`, the backups,
   Docker's data and Tailscale's state on the encrypted disk. Step 1's disk check reads the 20 GB
   boot disk, which passes. In SKILL.md section 3, `<public IP>` is `$IP`.
A6. **Unlock after every restart (`public` and `private`).** A reboot, a stop and start, or AWS's
   maintenance brings the server back locked: Docker, containerd and Tailscale don't start, and the
   relay doesn't answer. AWS emails the account before its scheduled maintenance. First run step A4
   again: a new report with the same measurement. Then send the key:
   ```bash
   ssh "${SSHO[@]}" root@$IP 'buzz-disk unlock' < "$W/disk-key"
   ```
   Check: it prints `PASS  unlocked; services started`, and SKILL.md section 3's check passes again
   within a minute or two. The messages and files from before the restart are there. In `private`
   mode, a stop and start gives the server a new public address for SSH: read it with step A2's
   `IP=` line, and add `IP=<new address>` to the end of `$W/server.env`. Members use the Tailscale name, which doesn't change.

**Shutting it down on AWS (`public` and `private`; ask first: it ends the community).** Do
compose.md's Shutting a server down first, with a backup copied off the server. Then delete what
step A2 made. Terminating the server deletes both disks:
```bash
aws ec2 terminate-instances --instance-ids "$IID" > /dev/null && aws ec2 wait instance-terminated --instance-ids "$IID"
[ -n "$ALLOC" ] && aws ec2 release-address --allocation-id "$ALLOC"
aws ec2 delete-security-group --group-id "$SG"
aws ec2 delete-key-pair --key-name buzz-aws
```
Check: `aws ec2 describe-volumes --filters Name=tag:Name,Values=buzz --query 'Volumes[].VolumeId' --output text`
prints nothing.
