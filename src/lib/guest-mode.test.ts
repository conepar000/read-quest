import { beforeEach, expect, it } from "vitest";
import { isGuestMode, setGuestMode } from "./guest-mode";
import { addReadingEntry, getProfile, removeReadingEntry, toggleGuestWishlist } from "./local-profile";
import { calculateLQGain } from "./lq-engine";

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

it("starts guest mode without an auth session", () => {
  setGuestMode(true);
  expect(isGuestMode()).toBe(true);
  expect(localStorage.getItem("lexis_profile")).toBeNull();
  setGuestMode(false);
  expect(isGuestMode()).toBe(false);
});

it("keeps guest scores and reading history separate from account progress", () => {
  const account = getProfile();
  const accountRaw = localStorage.getItem("lexis_profile");
  setGuestMode(true);
  addReadingEntry({ bookId: "charlotte", bookTitle: "Charlotte's Web", bookAuthor: "E.B. White", bookDifficulty: 1.5, bookGenre: "Children", lqGained: 38, completedAt: "2026-12-09" });
  expect(getProfile().lqScore).toBe(138);
  expect(localStorage.getItem("lexis_profile")).toBe(accountRaw);
  setGuestMode(false);
  expect(getProfile().lqScore).toBe(account.lqScore);
  expect(getProfile().readingHistory).toHaveLength(0);
  setGuestMode(true);
  expect(getProfile().readingHistory).toHaveLength(1);
  removeReadingEntry("charlotte", "2026-12-09");
  expect(getProfile().lqScore).toBe(100);
});

it("stores guest wishlist separately", () => {
  setGuestMode(true);
  expect(toggleGuestWishlist("charlotte")).toBe(true);
  expect(getProfile().wishlist).toEqual(["charlotte"]);
  expect(toggleGuestWishlist("charlotte")).toBe(false);
  expect(getProfile().wishlist).toEqual([]);
  setGuestMode(false);
  expect(getProfile().wishlist).toBeUndefined();
});

it("uses the revised 1.5 Charlotte's Web rating for guest rewards", () => {
  expect(calculateLQGain(100, 1.5, 184)).toBe(38);
});