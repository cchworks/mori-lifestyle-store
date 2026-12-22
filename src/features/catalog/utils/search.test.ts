import { describe, expect, it } from "vitest";
import { normalizeText, scoreDocument, tokenize } from "./search";

const doc = { title: "麻糬兔兔絨毛娃娃", body: ["療癒小物", "超細纖維短毛絨，親膚不刺癢", "S 15cm"] };

describe("normalizeText", () => {
  it("folds width, case, 台/臺 and punctuation", () => {
    expect(normalizeText("Ａ５ 筆記本")).toBe("a5筆記本");
    expect(normalizeText("台灣・製")).toBe("臺灣製");
  });
});

describe("scoreDocument", () => {
  const score = (q: string) => scoreDocument(tokenize(q), doc);

  it("matches everything for an empty query", () => {
    expect(score("")).toBeGreaterThan(0);
  });

  it("ranks title matches above body matches", () => {
    expect(score("兔兔")).toBeGreaterThan(score("療癒"));
    expect(score("療癒")).toBeGreaterThan(0);
  });

  it("requires every token to match", () => {
    expect(score("兔兔 療癒")).toBeGreaterThan(0);
    expect(score("兔兔 馬克杯")).toBe(0);
  });

  it("tolerates a missing middle word in Chinese (fuzzy bigrams)", () => {
    expect(score("兔兔娃娃")).toBeGreaterThan(0);
  });

  it("does not fuzzy-match unrelated text", () => {
    expect(score("香氛蠟燭")).toBe(0);
  });
});
