export type LabsProjectStatus = "Live" | "Building Next" | "Planned";

export interface LabsProject {
  id: string;
  name: string;
  status: LabsProjectStatus;
  tagline: string;
  href: string | null;
  isInternal: boolean;
}

export const LABS_CATALOG: LabsProject[] = [
  {
    id: "commitreceipt",
    name: "CommitReceipt",
    status: "Live",
    tagline:
      "Turn any public GitHub profile or repo into a brutally honest thermal-paper coding receipt.",
    href: "/",
    isInternal: true,
  },
  {
    id: "amicited",
    name: "AmICited",
    status: "Building Next",
    tagline:
      "One-time AI search visibility snapshot showing how ChatGPT, Perplexity, and Gemini describe your product.",
    href: null,
    isInternal: false,
  },
  {
    id: "saas-graveyard",
    name: "SaaS Graveyard",
    status: "Planned",
    tagline:
      "A digital cemetery and post-mortem archive where indie makers mint honest tombstones for retired side projects.",
    href: null,
    isInternal: false,
  },
  {
    id: "handoffpage",
    name: "HandoffPage",
    status: "Planned",
    tagline:
      "Generate a clean 5-minute Website Owner's Manual for freelance client handoffs without endless Loom videos.",
    href: null,
    isInternal: false,
  },
];
