import { isOnlyStopWords } from "../../public/utils/stopwords-util.js";
import searchCitizenByUsername from "../../utils/search/searchCitizenByUsername.js";
import searchCitizenByStatus from "../../utils/search/searchCitizenByStatus.js";
import searchAnnouncement from "../../utils/search/searchAnnouncement.js";
import searchPublicMsg from "../../utils/search/searchPublicMsg.js";
import searchPrivateMsg from "../../utils/search/searchPrivateMsg.js";

const context = {
  citizens: [
    {
      username: "Alice",
      lowercase_username: "alice",
      isOnline: true,
      status: "undefined",
    },
    {
      username: "Bob",
      lowercase_username: "bob",
      isOnline: false,
      status: "ok",
    },
    {
      username: "Alicia",
      lowercase_username: "alicia",
      isOnline: true,
      status: "undefined",
    },
  ],
};

describe("isOnlyStopWords", () => {
  test("should return true for input with only stop words", () => {
    expect(isOnlyStopWords("not")).toBe(true);
  });

  test("should return false for input with non-stop words", () => {
    expect(isOnlyStopWords("not only stop words")).toBe(false);
  });
});

describe("search strategies: citizen by username", () => {
  const strategy = new searchCitizenByUsername();

  test("returns matching users by partial username (positive)", () => {
    const result = strategy.search("ali", context);
    expect(result.map((u) => u.username)).toEqual(["Alice", "Alicia"]);
  });

  test("returns empty array when no match (negative)", () => {
    const result = strategy.search("zach", context);
    expect(result).toEqual([]);
  });
});

describe("search strategies: citizen by status", () => {
  const strategy = new searchCitizenByStatus();

  test("returns matching citizens by status (positive)", () => {
    const result = strategy.search("undefined", context);
    expect(result.map((c) => c.username)).toEqual(["Alice", "Alicia"]);
  });

  test("returns empty array when status does not match (negative)", () => {
    const result = strategy.search("emergency", context);
    expect(result).toEqual([]);
  });
});

const context_private = {
  chatId: "abc",
  getPrivateMessages: () => [
    { message: "Hello there", date: "2025-01-01" },
    { message: "Urgent help needed", date: "2025-02-01" },
    { message: "And the but", date: "2025-03-01" },
  ],
};

describe("search strategies: private message", () => {
  const strategy = new searchPrivateMsg();

  test("returns messages matching keywords (positive)", () => {
    const result = strategy.search("help", context_private);
    expect(result.length).toBe(1);
    expect(result[0].message).toContain("help");
  });

  test("returns empty array for no matching", () => {
    const result = strategy.search("people", context_private);
    expect(result).toEqual([]);
  });
});

describe("search strategies: private message", () => {});

const context_public_masg = {
  publicMessages: [
    { message: "Emergency at central park", date: "2025-01-01" },
    { message: "Just checking in", date: "2025-02-01" },
    { message: "And the but", date: "2025-03-01" },
  ],
};

describe("search strategies: public message", () => {
  const strategy = new searchPublicMsg();

  test("returns messages with real keywords (positive)", () => {
    const result = strategy.search("emergency", context_public_masg);
    expect(result[0].message).toMatch(/emergency/i);
  });

  test("returns empty array for no matching", () => {
    const result = strategy.search("people", context_public_masg);
    expect(result).toEqual([]);
  });
});

describe('search strategies: public announcement', () => {
    const strategy = new searchAnnouncement();
  
    const context = {
      announcements: [
        { message: 'System maintenance tonight', timestamp: '2025-01-01' },
        { message: 'Emergency update for all users', timestamp: '2025-02-01' },
        { message: 'New feature released', timestamp: '2025-03-01' }
      ]
    };
  
    test('returns announcements containing the keyword (positive case)', () => {
      const result = strategy.search('update', context);
      expect(result.length).toBe(1);
      expect(result[0].message).toMatch(/update/i);
    });
  
    test('returns empty array when no announcement matches the keyword (negative case)', () => {
      const result = strategy.search('holiday', context);
      expect(result).toEqual([]);
    });
  });
  
