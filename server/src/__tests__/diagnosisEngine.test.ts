import { describe, expect, it } from "vitest";
import { selectDiagnosis } from "../utils/diagnosisEngine.js";

describe("diagnosisEngine", () => {
  it("covers all 8 deterministic priority rules", () => {
    expect(
      selectDiagnosis({
        commits: 0,
        recentCommitsForRatio: 0,
        publicRepos: 0,
        stars: 0,
        afterMidnight: 0,
        weekendCommits: 0,
        longestStreak: 0,
      })
    ).toBe("PROFESSIONAL LURKER (ZERO PUBLIC CRIMES)");

    expect(
      selectDiagnosis({
        commits: 0,
        recentCommitsForRatio: 0,
        publicRepos: 4,
        stars: 50,
        afterMidnight: 0,
        weekendCommits: 0,
        longestStreak: 0,
      })
    ).toBe("STEALTH MODE OR PRIVATE REPO NINJA");

    expect(
      selectDiagnosis({
        commits: 20,
        recentCommitsForRatio: 20,
        publicRepos: 5,
        stars: 1000,
        afterMidnight: 8, // 40% > 35%
        weekendCommits: 12,
        longestStreak: 40,
      })
    ).toBe("CERTIFIED NOCTURNAL BUG FACTORY");

    expect(
      selectDiagnosis({
        commits: 20,
        recentCommitsForRatio: 20,
        publicRepos: 5,
        stars: 1000,
        afterMidnight: 2,
        weekendCommits: 9, // 45% > 40%
        longestStreak: 40,
      })
    ).toBe("ALLERGIC TO TOUCHING GRASS");

    expect(
      selectDiagnosis({
        commits: 20,
        recentCommitsForRatio: 20,
        publicRepos: 5,
        stars: 500,
        afterMidnight: 1,
        weekendCommits: 1,
        longestStreak: 40,
      })
    ).toBe("ACCIDENTAL OPEN-SOURCE CELEBRITY");

    expect(
      selectDiagnosis({
        commits: 50,
        recentCommitsForRatio: 20,
        publicRepos: 45,
        stars: 100,
        afterMidnight: 1,
        weekendCommits: 1,
        longestStreak: 30,
      })
    ).toBe("GREEN-SQUARE ADDICT (SEND HELP)");

    expect(
      selectDiagnosis({
        commits: 50,
        recentCommitsForRatio: 20,
        publicRepos: 40,
        stars: 100,
        afterMidnight: 1,
        weekendCommits: 1,
        longestStreak: 5,
      })
    ).toBe("SERIAL SIDE-PROJECT STARTER");

    expect(
      selectDiagnosis({
        commits: 15,
        recentCommitsForRatio: 15,
        publicRepos: 3,
        stars: 25,
        afterMidnight: 1,
        weekendCommits: 1,
        longestStreak: 4,
      })
    ).toBe("SHIPPING AT 2AM FOR $0.00 MRR");
  });
});
