export type LabsProjectStatus = "Live";

export interface LabsProject {
  id: string;
  name: string;
  status: LabsProjectStatus;
  tagline: string;
  href: string;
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
];
