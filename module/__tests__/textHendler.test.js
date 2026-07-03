const { addPremiumDays, checkReferralReward } = require("../../Hendler/textHendler.js");

describe("addPremiumDays", () => {
  it("adds premium days to a non-premium user", async () => {
    const user = {
      premium: false,
      premium_exp: null,
      save: jest.fn().mockResolvedValue()
    };

    await addPremiumDays(user, 30);

    expect(user.premium).toBe(true);
    expect(user.premium_exp).toBeInstanceOf(Date);
    expect(user.save).toHaveBeenCalled();
  });

  it("extends premium days for an already premium user", async () => {
    const future = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000);
    const user = {
      premium: true,
      premium_exp: future,
      save: jest.fn().mockResolvedValue()
    };

    await addPremiumDays(user, 7);

    expect(user.premium).toBe(true);
    // 7 days added to future date (not now)
    const expected = new Date(future.getTime() + 7 * 24 * 60 * 60 * 1000);
    expect(user.premium_exp.getTime()).toBe(expected.getTime());
    expect(user.save).toHaveBeenCalledTimes(1);
  });

  it("uses default 30 days when not specified", async () => {
    const user = {
      premium: false,
      premium_exp: null,
      save: jest.fn().mockResolvedValue()
    };

    await addPremiumDays(user);

    const expected = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    expect(user.premium_exp.getTime()).toBeCloseTo(expected.getTime(), -2);
  });

  it("starts from now when premium_exp is in the past", async () => {
    const past = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const user = {
      premium: true,
      premium_exp: past,
      save: jest.fn().mockResolvedValue()
    };

    await addPremiumDays(user, 5);

    // Should use now as base, not past date, because premium_exp <= now
    const expected = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    expect(user.premium_exp.getTime()).toBeCloseTo(expected.getTime(), -2);
  });
});

describe("checkReferralReward", () => {
  it("rewards premium when milestone reached (exactly 5 referrals)", async () => {
    const user = {
      referral_count: 5,
      referral_rewarded: 0,
      premium: false,
      premium_exp: null,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBe(5);
    expect(user.premium).toBe(true);
    expect(user.referral_rewarded).toBe(5);
    expect(user.save).toHaveBeenCalledTimes(2);
  });

  it("rewards premium when milestone reached (10 referrals, rewarded 5)", async () => {
    const user = {
      referral_count: 10,
      referral_rewarded: 5,
      premium: false,
      premium_exp: null,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBe(10);
    expect(user.referral_rewarded).toBe(10);
  });

  it("does not reward when below 5 referrals", async () => {
    const user = {
      referral_count: 3,
      referral_rewarded: 0,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBeNull();
    expect(user.save).not.toHaveBeenCalled();
  });

  it("does not reward when no new milestone", async () => {
    const user = {
      referral_count: 7,
      referral_rewarded: 5,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBeNull();
    expect(user.save).not.toHaveBeenCalled();
  });

  it("rewards exactly at every 5 milestone (15 referrals, rewarded 10)", async () => {
    const user = {
      referral_count: 15,
      referral_rewarded: 10,
      premium: false,
      premium_exp: null,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBe(15);
    expect(user.referral_rewarded).toBe(15);
  });

  it("does not double-reward the same milestone", async () => {
    const user = {
      referral_count: 5,
      referral_rewarded: 5,
      save: jest.fn().mockResolvedValue()
    };

    const result = await checkReferralReward(user);

    expect(result).toBeNull();
    expect(user.save).not.toHaveBeenCalled();
  });
});
