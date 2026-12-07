export interface DiagnosisInput {
  commits: number;
  recentCommitsForRatio: number;
  publicRepos: number;
  stars: number;
  afterMidnight: number;
  weekendCommits: number;
  longestStreak: number;
}

export function selectDiagnosis(input: DiagnosisInput): string {
  if (input.commits === 0 && input.publicRepos === 0) {
    return "PROFESSIONAL LURKER (ZERO PUBLIC CRIMES)";
  }

  if (input.commits === 0) {
    return "STEALTH MODE OR PRIVATE REPO NINJA";
  }

  const afterMidnightRatio =
    input.recentCommitsForRatio > 0
      ? input.afterMidnight / input.recentCommitsForRatio
      : 0;
  if (input.afterMidnight >= 10 || afterMidnightRatio > 0.35) {
    return "CERTIFIED NOCTURNAL BUG FACTORY";
  }

  const weekendRatio =
    input.recentCommitsForRatio > 0
      ? input.weekendCommits / input.recentCommitsForRatio
      : 0;
  if (input.weekendCommits >= 10 || weekendRatio > 0.4) {
    return "ALLERGIC TO TOUCHING GRASS";
  }

  if (input.stars >= 500) {
    return "ACCIDENTAL OPEN-SOURCE CELEBRITY";
  }

  if (input.longestStreak >= 30) {
    return "GREEN-SQUARE ADDICT (SEND HELP)";
  }

  if (input.publicRepos >= 40) {
    return "SERIAL SIDE-PROJECT STARTER";
  }

  return "SHIPPING AT 2AM FOR $0.00 MRR";
}
