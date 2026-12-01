# Screenshots for Buzz on Umbrel

The walkthrough on `/umbrel/` shows real screens only, in `site/src/assets/umbrel/`:

- **Umbrel's own screens** (`umbrel-*.webp`): a throwaway umbrelOS, with Buzz Relay from Umbrel's App Store.
  `umbrel.cjs` blurs the app's password in the page before it takes the screenshot, so no file holds it. It takes
  no screenshot of Umbrel's home screen, which shows the account's name.
- **The setup page** (every other file): Buzz Relay's setup page from the `umbrel` branch, run by `preview.py` with
  mocked states, the sample addresses `buzz.yourteam.com` and `buzz.tail1234.ts.net`, and a random sample public
  ID in `sample-npub.txt`. The private network's device check is answered in the browser, as a device on the
  tailnet sees it.
- **Cloudflare's and Tailscale's own pages** (`cf-*.webp`, `ts-*.webp`): taken by hand on 2026-12-01 during a real
  setup on the throwaway Umbrel, in a signed-in browser, with the domain, email and tailnet swapped for samples in the
  page before the screenshot and the profile picture covered. Tailscale's sign-in page is from a browser with no
  account. The test tunnel, its DNS record, the sign-in's API token and the test machine were deleted afterwards.
  The scripts here don't retake these, and `crop.py` keeps their entries in `sizes.json`.

To take them again, for example when the setup page changes:

```bash
cd site/build/umbrel-shots
git show origin/umbrel:umbrel/setup-page/setup.py > setup.py
./start.sh
```

```bash
PLAYWRIGHT=<path to the playwright module> node shots.cjs <work dir>/cap
```

```bash
UMBREL_PASSWORD_FILE=<file> PLAYWRIGHT=<path to the playwright module> node umbrel.cjs <work dir>/raw 960 600
```

```bash
python3 crop.py <work dir> ../../src/assets/umbrel
```

```bash
pkill -f "preview.py 88"
```

`umbrel.cjs` needs a throwaway umbrelOS at `UMBREL_URL` (default `http://localhost:18080`) without Buzz Relay, and
it installs Buzz Relay there. Local servers and Chrome need the sandbox off. `crop.py` also writes `sizes.json`,
which the page reads to keep each screenshot's place before it loads. Look at every new screenshot before you commit
it: nothing personal, no real address and no password.
