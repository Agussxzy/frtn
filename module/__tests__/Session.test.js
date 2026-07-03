jest.mock("fs");

const fs = require("fs");
const Session = require("../Session.js");

const EMPTY_STORAGE = JSON.stringify({
  userStep: {}, userData: {}, lastMesage_id: {}, cooldown: {}
});

beforeEach(() => {
  jest.clearAllMocks();
  // Reset internal state by loading empty storage
  fs.existsSync.mockReturnValue(true);
  fs.readFileSync.mockReturnValue(EMPTY_STORAGE);
  Session.loadStorage();
});

describe("Session.js", () => {
  describe("loadStorage", () => {
    it("loads data from file when it exists", () => {
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify({
        userStep: { "1": "stepA" },
        userData: {},
        lastMesage_id: { "2": 100 },
        cooldown: { "3": { ssh: 1700000000 } }
      }));
      Session.loadStorage();

      expect(fs.readFileSync).toHaveBeenCalledWith("./storage.json");
      expect(Session.getUserStep()).toEqual({ "1": "stepA" });
      expect(Session.getlastMesage_id()).toEqual({ "2": 100 });
      expect(Session.getJeda()).toEqual({ "3": { ssh: 1700000000 } });
    });

    it("handles corrupt JSON gracefully", () => {
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue("not-json{{{");
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      Session.loadStorage();

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it("does nothing when file does not exist", () => {
      jest.clearAllMocks();
      fs.existsSync.mockReturnValue(false);

      Session.loadStorage();

      expect(fs.readFileSync).not.toHaveBeenCalled();
      expect(Session.getUserStep()).toEqual({});
    });
  });

  describe("setUserStep / getUserStep / clearUserStep", () => {
    it("sets and gets a user step", () => {
      Session.setUserStep("user1", "awaiting_input");
      expect(Session.getUserStep()).toEqual({ user1: "awaiting_input" });
    });

    it("clears a user step", () => {
      Session.setUserStep("user1", "step");
      Session.clearUserStep("user1");
      expect(Session.getUserStep()).toEqual({});
    });

    it("clearUserStep does not throw for missing user", () => {
      expect(() => Session.clearUserStep("nonexistent")).not.toThrow();
    });
  });

  describe("setlastMesage_id / getlastMesage_id / clearlastMesage_id", () => {
    it("sets and gets last message id", () => {
      Session.setlastMesage_id("user1", 123);
      expect(Session.getlastMesage_id()).toEqual({ user1: 123 });
    });

    it("clears last message id", () => {
      Session.setlastMesage_id("user1", 123);
      Session.clearlastMesage_id("user1");
      expect(Session.getlastMesage_id()).toEqual({});
    });

    it("clearlastMesage_id does not throw for missing user", () => {
      expect(() => Session.clearlastMesage_id("nonexistent")).not.toThrow();
    });
  });

  describe("setJeda / getJeda", () => {
    it("setJeda works with new userId (bug was fixed)", () => {
      expect(() => Session.setJeda("newUser", "ssh", 1700000000)).not.toThrow();
      const jeda = Session.getJeda();
      expect(jeda.newUser.ssh).toBe(1700000000);
    });

    it("setJeda works for existing userId", () => {
      Session.setJeda("existingUser", "v2ray", 1800000000);
      const jeda = Session.getJeda();
      expect(jeda.existingUser.v2ray).toBe(1800000000);
    });

    it("setJeda stores multiple types for same user", () => {
      Session.setJeda("u1", "ssh", 100);
      Session.setJeda("u1", "v2ray", 200);
      const jeda = Session.getJeda();
      expect(jeda.u1.ssh).toBe(100);
      expect(jeda.u1.v2ray).toBe(200);
    });

    it("getJeda returns cooldown object", () => {
      expect(Session.getJeda()).toEqual({});
    });
  });

  describe("saveStorage", () => {
    it("writes data to file", () => {
      Session.setUserStep("u1", "step");
      expect(fs.writeFileSync).toHaveBeenCalled();
      const callArg = JSON.parse(fs.writeFileSync.mock.calls[0][1]);
      expect(callArg.userStep).toEqual({ u1: "step" });
    });

    it("handles write errors gracefully", () => {
      fs.writeFileSync.mockImplementation(() => { throw new Error("disk full"); });
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      Session.setUserStep("x", "y");

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
