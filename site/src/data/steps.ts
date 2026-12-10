/**
 * The setup steps: the skill's own Markdown, parsed at build time (build/skill.ts), so every
 * command and check on the page is what agents read and run. Edit the skill, not this file. Only
 * the first step and the join screen are the page's own.
 */
import skill from "virtual:skill-steps";
import type { Track } from "../lib/values";
import { SUMMARIES } from "./summaries";

export interface StepDef {
  id: string;
  title: string;
  tracks: Track[];
  badge?: string;
  /** what the step does, in one line (summaries.ts) */
  summary: string;
  /** the step as HTML, with {{KEYS}} the panel fills in */
  html: string;
  joinMock?: boolean;
}

export interface FixDef {
  tracks: Track[];
  symptom: string;
  fix: string;
}

// a confidential VM's steps copy the skill's Phala files from this download too
const ALL: Track[] = ["vps", "vps-private", "cvm-aws", "cvm-aws-private", "cvm", "cvm-private", "own-public", "own-private", "practice", "k8s", "k8s-private"];

/** The skill's checks run its scripts; an agent already has them, a reader downloads them here, where the steps run them from. */
const GET_SKILL: StepDef = {
  id: "get-skill",
  title: "Get the runbook and prepare your identity",
  tracks: ALL,
  summary: SUMMARIES["get-skill"],
  html: `<p>Download the shared runbook and its checks. The steps below use this local copy. Inspect it before granting server access.</p>
<pre class="cmd">mkdir -p ${skill.home} &amp;&amp; curl -fsSL {{SKILL_ARCHIVE}} | tar -xz -C ${skill.home}</pre>${skill.preparation}`,
};

export const STEPS: StepDef[] = [
  GET_SKILL,
  ...skill.steps.map((s) => ({ ...s, summary: SUMMARIES[s.id], badge: s.optional ? "Optional" : undefined, joinMock: s.id === "skill-4" })),
];

export const FIXES: FixDef[] = skill.fixes;

/** operations.md's tasks, for the operations cards. */
export const OPS = skill.ops;
