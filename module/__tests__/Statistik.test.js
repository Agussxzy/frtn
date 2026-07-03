const mockCount = jest.fn();

jest.mock("../../model/User.js", () => ({
  count: (...args) => mockCount(...args)
}));

const { countUsers, countUsersThisMonth } = require("../Statistik.js");

beforeEach(() => {
  mockCount.mockReset();
});

describe("Statistik", () => {
  describe("countUsers", () => {
    it("returns total user count", async () => {
      mockCount.mockResolvedValue(42);
      const total = await countUsers();
      expect(total).toBe(42);
      expect(mockCount).toHaveBeenCalledWith();
    });

    it("returns 0 when no users", async () => {
      mockCount.mockResolvedValue(0);
      const total = await countUsers();
      expect(total).toBe(0);
    });
  });

  describe("countUsersThisMonth", () => {
    it("returns count of users created this month", async () => {
      mockCount.mockResolvedValue(5);
      const total = await countUsersThisMonth();
      expect(total).toBe(5);
      expect(mockCount).toHaveBeenCalledTimes(1);
      const callArg = mockCount.mock.calls[0][0];
      expect(callArg).toHaveProperty("where");
      expect(callArg.where).toHaveProperty("createdAt");
    });

    it("returns 0 when no new users this month", async () => {
      mockCount.mockResolvedValue(0);
      const total = await countUsersThisMonth();
      expect(total).toBe(0);
    });

    it("creates correct date range bounded by Symbol(between)", async () => {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);

      mockCount.mockResolvedValue(3);
      await countUsersThisMonth();

      const whereCreatedAt = mockCount.mock.calls[0][0].where.createdAt;
      const symbols = Object.getOwnPropertySymbols(whereCreatedAt);
      expect(symbols.length).toBe(1);
      const between = whereCreatedAt[symbols[0]];
      expect(between).toBeInstanceOf(Array);
      expect(between).toHaveLength(2);
      expect(new Date(between[0]).getTime()).toBe(start.getTime());
      expect(new Date(between[1]).getTime()).toBe(end.getTime());
    });
  });
});
