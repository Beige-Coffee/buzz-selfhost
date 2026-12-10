# Self-hosting Buzz

An agent skill, a guide and end-to-end tests for running your own [Buzz](https://github.com/block/buzz)
relay: on a VPS, a confidential VM on AWS or Phala Cloud, your own hardware, a private Tailscale network or
Kubernetes.
A community project, not an official Buzz or Block site or skill.

- **Guide:** https://self-host.buzz
- **Umbrel:** https://self-host.buzz/umbrel/ walks through Buzz Relay, the app in Umbrel's App Store
  ([getumbrel/umbrel-apps#6291](https://github.com/getumbrel/umbrel-apps/pull/6291)). Its package and tests live on the
  [`umbrel`](https://github.com/Beige-Coffee/buzz-selfhost/tree/umbrel) branch.
- **Skill:** [`skills/self-host-buzz`](skills/self-host-buzz), in the open [Agent Skills](https://agentskills.io)
  format. Install it into Claude Code, Codex, Goose or another agent:
  ```bash
  npx skills add Beige-Coffee/buzz-selfhost --skill self-host-buzz -g
  ```
- **Tests:** [`tests/`](tests) runs the skill's commands on real servers, and
  [`tests/runs/`](tests/runs) keeps every recorded run.
- **Site:** [`site/`](site) renders the skill's own steps, so the guide and the skill stay in step.

Working on it, as a person or an agent: start with [AGENTS.md](AGENTS.md), then
[docs/decisions.md](docs/decisions.md) and [docs/research.md](docs/research.md).

A test version, not official Block documentation. Licensed under [Apache-2.0](LICENSE).
