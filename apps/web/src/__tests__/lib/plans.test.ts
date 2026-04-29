import { canCreateBot, canUseAI, canUseCustomAI, canUseCustomFlows, getPlanLimits, PLANS } from "@/lib/plans";

describe("getPlanLimits", () => {
  it("returns zero limits for FREE plan", () => {
    const limits = getPlanLimits("FREE");
    expect(limits.maxBots).toBe(0);
    expect(limits.aiEnabled).toBe(false);
  });

  it("returns correct limits for BASIC plan", () => {
    const limits = getPlanLimits("BASIC");
    expect(limits.maxBots).toBe(1);
    expect(limits.aiEnabled).toBe(true);
    expect(limits.customAI).toBe(false);
  });

  it("returns unlimited bots for PRO plan", () => {
    const limits = getPlanLimits("PRO");
    expect(limits.maxBots).toBe(-1);
    expect(limits.customFlows).toBe(true);
  });
});

describe("canCreateBot", () => {
  it("returns false for FREE plan", () => {
    expect(canCreateBot("FREE", 0)).toBe(false);
  });

  it("allows BASIC to create 1 bot", () => {
    expect(canCreateBot("BASIC", 0)).toBe(true);
    expect(canCreateBot("BASIC", 1)).toBe(false);
  });

  it("allows MEDIUM to create up to 5 bots", () => {
    expect(canCreateBot("MEDIUM", 4)).toBe(true);
    expect(canCreateBot("MEDIUM", 5)).toBe(false);
  });

  it("allows PRO to create unlimited bots", () => {
    expect(canCreateBot("PRO", 100)).toBe(true);
  });
});

describe("canUseAI", () => {
  it("returns false for FREE", () => expect(canUseAI("FREE")).toBe(false));
  it("returns true for BASIC and above", () => {
    expect(canUseAI("BASIC")).toBe(true);
    expect(canUseAI("MEDIUM")).toBe(true);
    expect(canUseAI("PRO")).toBe(true);
  });
});

describe("canUseCustomAI", () => {
  it("returns false for BASIC", () => expect(canUseCustomAI("BASIC")).toBe(false));
  it("returns true for MEDIUM and PRO", () => {
    expect(canUseCustomAI("MEDIUM")).toBe(true);
    expect(canUseCustomAI("PRO")).toBe(true);
  });
});

describe("canUseCustomFlows", () => {
  it("returns false for BASIC and MEDIUM", () => {
    expect(canUseCustomFlows("BASIC")).toBe(false);
    expect(canUseCustomFlows("MEDIUM")).toBe(false);
  });
  it("returns true only for PRO", () => expect(canUseCustomFlows("PRO")).toBe(true));
});

describe("PLANS", () => {
  it("has correct price for BASIC", () => expect(PLANS.BASIC.price).toBe(2900));
  it("has correct price for MEDIUM", () => expect(PLANS.MEDIUM.price).toBe(7900));
  it("has correct price for PRO", () => expect(PLANS.PRO.price).toBe(19900));
  it("all plans have features list", () => {
    Object.values(PLANS).forEach((p) => {
      expect(p.features.length).toBeGreaterThan(0);
    });
  });
});
