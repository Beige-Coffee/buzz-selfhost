#!/bin/zsh
# Starts one preview of the setup page per scenario, on ports 8801 up, and lists them in ports.txt.
cd "$(dirname "$0")"
rm -f ports.txt
i=8801
for s in login setup funnel-login funnel-consent funnel-live private-login private-consent private-live domain-dns domain-working domain-live domain-moderation; do
  nohup python3 -I preview.py $i $s > /dev/null 2>&1 &
  echo "$s $i" >> ports.txt
  i=$((i+1))
done
echo "started: $(wc -l < ports.txt) previews"
