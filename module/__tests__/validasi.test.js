describe("validasi.js", () => {
  const OLD_OWNER = process.env.OWNER;

  beforeEach(() => {
    process.env.OWNER = "12345,67890";
  });

  afterEach(() => {
    process.env.OWNER = OLD_OWNER;
  });

  describe("isOwner", () => {
    let validasi;

    beforeEach(() => {
      validasi = require("../validasi.js");
    });

    it("returns true for an owner ID", () => {
      expect(validasi.isOwner(12345)).toBe(true);
    });

    it("returns true for string numeric owner ID", () => {
      expect(validasi.isOwner("67890")).toBe(true);
    });

    it("returns false for a non-owner ID", () => {
      expect(validasi.isOwner(99999)).toBe(false);
    });

    it("handles single owner", () => {
      process.env.OWNER = "555";
      const v = require("../validasi.js");
      expect(v.isOwner(555)).toBe(true);
      expect(v.isOwner(556)).toBe(false);
    });
  });

  describe("isNumber", () => {
    let validasi;

    beforeEach(() => {
      validasi = require("../validasi.js");
    });

    it("returns true for positive integer", () => {
      expect(validasi.isNumber("42")).toBe(true);
    });

    it("returns true for negative integer", () => {
      expect(validasi.isNumber("-7")).toBe(true);
    });

    it("returns true for positive decimal", () => {
      expect(validasi.isNumber("3.14")).toBe(true);
    });

    it("returns true for negative decimal", () => {
      expect(validasi.isNumber("-0.5")).toBe(true);
    });

    it("returns true for zero", () => {
      expect(validasi.isNumber("0")).toBe(true);
    });

    it("returns false for non-numeric string", () => {
      expect(validasi.isNumber("abc")).toBe(false);
    });

    it("returns false for empty string", () => {
      expect(validasi.isNumber("")).toBe(false);
    });

    it("returns false for mixed string", () => {
      expect(validasi.isNumber("12a34")).toBe(false);
    });

    it("returns false for string with spaces", () => {
      expect(validasi.isNumber(" 42")).toBe(false);
    });

    it("returns false for null", () => {
      expect(validasi.isNumber(null)).toBe(false);
    });

    it("returns false for undefined", () => {
      expect(validasi.isNumber(undefined)).toBe(false);
    });

    it("returns false for number with two decimals", () => {
      expect(validasi.isNumber("1.2.3")).toBe(false);
    });

    it("returns false for number with trailing dot", () => {
      expect(validasi.isNumber("12.")).toBe(false);
    });

    it("returns true for large number", () => {
      expect(validasi.isNumber("9999999999999")).toBe(true);
    });

    it("handles regex edge: just a minus sign", () => {
      expect(validasi.isNumber("-")).toBe(false);
    });

    it("handles regex edge: just a dot", () => {
      expect(validasi.isNumber(".")).toBe(false);
    });
  });
});
