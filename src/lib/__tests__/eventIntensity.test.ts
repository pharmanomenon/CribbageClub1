import { describe, it, expect } from "vitest";
import {
  classifyPeggingScore,
  classifyShowResult,
  classifyWin,
  classifyScoreJump,
} from "../eventIntensity";
import type { PeggingScore, ScoringResult } from "@/engine/types";

function peggingScore(
  total: number,
  components: PeggingScore["components"],
): PeggingScore {
  return { total, components };
}

function showResult(
  total: number,
  components: ScoringResult["components"] = [],
): ScoringResult {
  return { total, components };
}

describe("classifyPeggingScore (recalibrated thresholds)", () => {
  it("go (0 points) is subtle", () => {
    const a = classifyPeggingScore(peggingScore(0, [{ kind: "go", points: 0 }]));
    expect(a.intensity).toBe("subtle");
    expect(a.isThirtyOne).toBe(false);
    expect(a.isQuad).toBe(false);
  });

  it("single fifteen (+2) is satisfying", () => {
    const a = classifyPeggingScore(peggingScore(2, [{ kind: "fifteen", points: 2 }]));
    expect(a.intensity).toBe("satisfying");
  });

  it("single pair (+2) is satisfying", () => {
    const a = classifyPeggingScore(peggingScore(2, [{ kind: "pair", points: 2 }]));
    expect(a.intensity).toBe("satisfying");
  });

  it("fifteen + pair (4) is explosive", () => {
    const a = classifyPeggingScore(
      peggingScore(4, [
        { kind: "fifteen", points: 2 },
        { kind: "pair", points: 2 },
      ]),
    );
    expect(a.intensity).toBe("explosive");
  });

  it("run of 3 (+3) is explosive", () => {
    const a = classifyPeggingScore(
      peggingScore(3, [{ kind: "run", points: 3, length: 3 }]),
    );
    expect(a.intensity).toBe("explosive");
  });

  it("pair royal (+6) is explosive", () => {
    const a = classifyPeggingScore(
      peggingScore(6, [{ kind: "pair_royal", points: 6 }]),
    );
    expect(a.intensity).toBe("explosive");
  });

  it("double pair royal (+12) is explosive + isQuad", () => {
    const a = classifyPeggingScore(
      peggingScore(12, [{ kind: "double_pair_royal", points: 12 }]),
    );
    expect(a.intensity).toBe("explosive");
    expect(a.isQuad).toBe(true);
  });

  it("thirty-one alone (+2) is satisfying + isThirtyOne", () => {
    const a = classifyPeggingScore(
      peggingScore(2, [{ kind: "thirty_one", points: 2 }]),
    );
    expect(a.intensity).toBe("satisfying");
    expect(a.isThirtyOne).toBe(true);
  });

  it("thirty-one + pair (+4) is explosive + isThirtyOne", () => {
    const a = classifyPeggingScore(
      peggingScore(4, [
        { kind: "pair", points: 2 },
        { kind: "thirty_one", points: 2 },
      ]),
    );
    expect(a.intensity).toBe("explosive");
    expect(a.isThirtyOne).toBe(true);
  });

  it("run of 5 (+5) is explosive (long-run override)", () => {
    const a = classifyPeggingScore(
      peggingScore(5, [{ kind: "run", points: 5, length: 5 }]),
    );
    expect(a.intensity).toBe("explosive");
  });
});

describe("classifyShowResult (recalibrated thresholds)", () => {
  it("0 is subtle", () => {
    expect(classifyShowResult(showResult(0)).intensity).toBe("subtle");
  });
  it("4 is subtle, 5 is satisfying (boundary)", () => {
    expect(classifyShowResult(showResult(4)).intensity).toBe("subtle");
    expect(classifyShowResult(showResult(5)).intensity).toBe("satisfying");
  });
  it("9 is satisfying, 10 is explosive (boundary)", () => {
    expect(classifyShowResult(showResult(9)).intensity).toBe("satisfying");
    expect(classifyShowResult(showResult(10)).intensity).toBe("explosive");
  });
  it("15 is explosive, 16 is legendary (boundary)", () => {
    expect(classifyShowResult(showResult(15)).intensity).toBe("explosive");
    expect(classifyShowResult(showResult(16)).intensity).toBe("legendary");
  });
  it("24 is legendary", () => {
    expect(classifyShowResult(showResult(24)).intensity).toBe("legendary");
  });
  it("29 is legendary + isPerfect29", () => {
    const a = classifyShowResult(showResult(29));
    expect(a.intensity).toBe("legendary");
    expect(a.isPerfect29).toBe(true);
  });
  it("28 is legendary but NOT isPerfect29", () => {
    const a = classifyShowResult(showResult(28));
    expect(a.intensity).toBe("legendary");
    expect(a.isPerfect29).toBe(false);
  });
});

describe("classifyWin", () => {
  it("loser at 100 is standard", () => {
    expect(classifyWin(121, 100)).toBe("standard");
  });
  it("loser at 91 is standard (boundary)", () => {
    expect(classifyWin(121, 91)).toBe("standard");
  });
  it("loser at 90 is skunk (boundary)", () => {
    expect(classifyWin(121, 90)).toBe("skunk");
  });
  it("loser at 61 is skunk (boundary)", () => {
    expect(classifyWin(121, 61)).toBe("skunk");
  });
  it("loser at 60 is double_skunk (boundary)", () => {
    expect(classifyWin(121, 60)).toBe("double_skunk");
  });
  it("loser at 0 is double_skunk", () => {
    expect(classifyWin(121, 0)).toBe("double_skunk");
  });
});

describe("classifyScoreJump (recalibrated thresholds)", () => {
  it("1 is subtle", () => expect(classifyScoreJump(1)).toBe("subtle"));
  it("2 is satisfying", () => expect(classifyScoreJump(2)).toBe("satisfying"));
  it("3 is explosive", () => expect(classifyScoreJump(3)).toBe("explosive"));
  it("5 is explosive", () => expect(classifyScoreJump(5)).toBe("explosive"));
  it("6 is explosive", () => expect(classifyScoreJump(6)).toBe("explosive"));
  it("11 is explosive", () => expect(classifyScoreJump(11)).toBe("explosive"));
  it("12 is legendary", () => expect(classifyScoreJump(12)).toBe("legendary"));
  it("29 is legendary", () => expect(classifyScoreJump(29)).toBe("legendary"));
});
