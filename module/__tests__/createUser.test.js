const mockFindOrCreate = jest.fn();
const mockUserInstance = { user_id: 123, username: "testuser" };

jest.mock("../../model/User.js", () => ({
  findOrCreate: (...args) => mockFindOrCreate(...args)
}));

const createUser = require("../createUser.js");

beforeEach(() => {
  mockFindOrCreate.mockReset();
});

describe("createUser", () => {
  it("returns user data when user is created", async () => {
    mockFindOrCreate.mockResolvedValue([mockUserInstance, true]);

    const result = await createUser(123, "testuser");

    expect(mockFindOrCreate).toHaveBeenCalledWith({
      where: { user_id: 123 },
      defaults: { username: "testuser" }
    });
    expect(result).toEqual({
      res: "berhasil membuat user",
      user: mockUserInstance,
      created: true
    });
  });

  it("returns user data when user already exists", async () => {
    mockFindOrCreate.mockResolvedValue([mockUserInstance, false]);

    const result = await createUser(123, "testuser");

    expect(result).toEqual({
      res: "berhasil membuat user",
      user: mockUserInstance,
      created: false
    });
  });

  it("returns error string on exception", async () => {
    mockFindOrCreate.mockRejectedValue(new Error("DB error"));

    const result = await createUser(123, "testuser");

    expect(result).toBe("gagal membuat user");
  });
});
