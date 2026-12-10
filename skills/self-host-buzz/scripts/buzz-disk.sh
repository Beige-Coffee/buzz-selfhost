#!/usr/bin/env bash
# The AWS layer for Buzz on an EC2 instance with AMD SEV-SNP. Runs on the server, as root.
# Keeps every piece of Buzz's data on an EBS volume encrypted inside the server (LUKS), with a key
# that comes in on stdin from the owner's computer and is never written to disk. The guide's usual
# paths are bind mounts onto that volume, so the VPS steps run unchanged:
#   /root (the bundle, .env, backups), /var/lib/docker, /var/lib/containerd, /var/lib/tailscale
# Docker, containerd and Tailscale only start while those paths are mounted, so after a restart
# nothing runs, and nothing writes to the plain boot disk, until the owner unlocks.
#
# Usage:
#   buzz-disk prepare                 check SEV-SNP, remove AWS's agent, root SSH, service guards
#   buzz-disk encrypt <vol-id> < key  format the data volume, move /root onto it, mount everything
#   buzz-disk unlock < key            after a restart: open, mount, start Docker and Tailscale
#   buzz-disk status                  what's open and mounted, and whether SEV-SNP is on
#   buzz-disk scan                    look for .env's secrets anywhere on the plain boot disk
set -euo pipefail

CONF=/etc/buzz-disk.conf
MAPPER=buzz
DATA=/srv/buzz
BINDS="root:/root docker:/var/lib/docker containerd:/var/lib/containerd tailscale:/var/lib/tailscale"
SERVICES="containerd docker tailscaled"

die() { echo "FAIL  $*" >&2; exit 1; }
[[ $(id -u) == 0 ]] || die "run as root"

# The key arrives on stdin. Keep it in /run (memory, which SEV-SNP encrypts) only as long as needed.
read_key() {
  [[ ! -t 0 ]] || die "pipe the key in on stdin"
  umask 077
  KEY=$(mktemp /run/buzz-key.XXXXXX)
  trap 'shred -u "$KEY" 2>/dev/null || rm -f "$KEY"' EXIT
  head -c 4096 > "$KEY"
  [[ $(stat -c %s "$KEY") -ge 32 ]] || die "the key is shorter than 32 bytes"
}

snp_line() { dmesg | grep -m1 -E 'Memory Encryption Features active:.*SEV-SNP' || true; }

mount_all() {
  mountpoint -q "$DATA" || mount /dev/mapper/$MAPPER "$DATA"
  for pair in $BINDS; do
    src=$DATA/${pair%%:*}; dst=${pair#*:}
    mkdir -p "$src" "$dst"
    mountpoint -q "$dst" || mount --bind "$src" "$dst"
  done
}

start_services() {
  systemctl daemon-reload
  for s in $SERVICES; do
    if systemctl cat "$s.service" > /dev/null 2>&1; then systemctl start "$s.service"; fi
  done
}

case ${1:-} in
  prepare)
    line=$(snp_line)
    [[ -n $line ]] || die "dmesg doesn't report SEV-SNP active"
    echo "PASS  $line"
    # AWS's management agent: with no IAM role it can't register, but nothing here needs it.
    if snap list amazon-ssm-agent > /dev/null 2>&1; then snap remove --purge amazon-ssm-agent > /dev/null; fi
    echo "PASS  amazon-ssm-agent removed"
    # Root logs in with the same key as the ubuntu user (the VPS steps and tests run as root).
    install -d -m 700 /root/.ssh
    install -m 600 /home/ubuntu/.ssh/authorized_keys /root/.ssh/authorized_keys
    # Each service starts only while its data path is a mount of the encrypted volume.
    for s in $SERVICES; do
      case $s in
        containerd) p=/var/lib/containerd ;;
        docker) p=/var/lib/docker ;;
        tailscaled) p=/var/lib/tailscale ;;
      esac
      install -d "/etc/systemd/system/$s.service.d"
      printf '[Unit]\nConditionPathIsMountPoint=%s\n' "$p" > "/etc/systemd/system/$s.service.d/buzz-disk.conf"
    done
    systemctl daemon-reload
    echo "PASS  containerd, docker and tailscaled start only on the encrypted volume"
    ;;

  encrypt)
    vol=${2:?usage: buzz-disk encrypt <vol-id> < key}
    [[ $vol =~ ^vol-[0-9a-f]{17}$ ]] || die "not an EBS volume id: $vol"
    dev=/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${vol/-/}
    [[ -b $dev ]] || die "no block device for $vol"
    [[ -z $(lsblk -no FSTYPE "$dev") ]] || die "$vol already holds a filesystem or LUKS: refusing"
    [[ -z $(lsblk -no MOUNTPOINTS "$dev") ]] || die "$vol is mounted"
    read_key
    cryptsetup luksFormat --type luks2 --batch-mode --key-file "$KEY" "$dev"
    cryptsetup open --key-file "$KEY" "$dev" $MAPPER
    mkfs.ext4 -q -L buzzdata /dev/mapper/$MAPPER
    printf 'DEV=%s\n' "$dev" > "$CONF"
    mkdir -p "$DATA"
    mount /dev/mapper/$MAPPER "$DATA"
    mkdir -p "$DATA/root"
    cp -a /root/. "$DATA/root/"
    mount_all
    start_services
    echo "PASS  $vol encrypted, open and mounted at $DATA"
    ;;

  unlock)
    [[ -f $CONF ]] || die "nothing encrypted yet"
    . "$CONF"
    if [[ ! -e /dev/mapper/$MAPPER ]]; then
      read_key
      cryptsetup open --key-file "$KEY" "$DEV" $MAPPER
    fi
    mount_all
    start_services
    echo "PASS  unlocked; services started"
    ;;

  status)
    line=$(snp_line)
    echo "SEV-SNP   ${line:-NOT ACTIVE}"
    if [[ -f $CONF ]]; then
      . "$CONF"
      echo "volume    $(blkid -o value -s TYPE "$DEV") on $DEV"
    else
      echo "volume    not encrypted yet"
    fi
    echo "open      $([[ -e /dev/mapper/$MAPPER ]] && echo yes || echo no)"
    for pair in $BINDS; do
      dst=${pair#*:}
      printf 'mount     %-20s %s\n' "$dst" "$(mountpoint -q "$dst" && echo encrypted || echo 'boot disk')"
    done
    for s in $SERVICES; do
      if systemctl cat "$s.service" > /dev/null 2>&1; then
        printf 'service   %-20s %s\n' "$s" "$(systemctl is-active "$s.service" || true)"
      fi
    done
    ;;

  scan)
    # The plain boot disk, seen without the bind mounts on top of it.
    env_file=/root/buzz/deploy/compose/.env
    [[ -f $env_file ]] || die "no .env: unlock first"
    umask 077
    pat=$(mktemp /run/buzz-pat.XXXXXX)
    view=$(mktemp -d /run/buzz-view.XXXXXX)
    trap 'umount "$view" 2>/dev/null; rmdir "$view"; shred -u "$pat"' EXIT
    # Each secret's value, 16 characters or longer, as a fixed string to look for.
    sed -nE 's/^[A-Z0-9_]*(PASSWORD|SECRET|KEY|TOKEN)[A-Z0-9_]*=//p' "$env_file" | tr -d "\"'" |
      awk 'length($0) >= 16' > "$pat"
    n=$(wc -l < "$pat")
    [[ $n -gt 0 ]] || die "found no secrets in .env to look for"
    mount --bind / "$view"
    for p in root var/lib/docker var/lib/containerd var/lib/tailscale; do
      printf 'boot disk /%-19s %s entries\n' "$p" "$(find "$view/$p" -mindepth 1 -maxdepth 1 2>/dev/null | wc -l)"
    done
    echo "plain /root holds: $(ls -A "$view/root" | tr '\n' ' ')"
    files=$( { grep -rIlF -f "$pat" "$view" --exclude-dir=proc --exclude-dir=sys --exclude-dir=dev \
      --exclude-dir=run --exclude-dir=snap 2>/dev/null || true; } | wc -l)
    echo "files on the boot disk holding any of $n secrets from .env: $files"
    boot=$(findmnt -no SOURCE / | sed -E 's/p?[0-9]+$//')
    raw=$(grep -caF -f "$pat" "$boot" 2>/dev/null; true)
    raw=${raw%%$'\n'*}
    echo "raw boot device ($boot) blocks holding any of them: ${raw:-0}"
    [[ $files == 0 && ${raw:-0} == 0 ]] && echo "PASS  no secret from .env on the boot disk" ||
      echo "FAIL  a secret from .env is on the boot disk"
    ;;

  *) sed -n '2,16p' "$0"; exit 2 ;;
esac
