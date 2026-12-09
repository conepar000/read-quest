const GUEST_KEY = "bookquest_guest";

export function isGuestMode(): boolean {
  return sessionStorage.getItem(GUEST_KEY) === "true";
}

export function setGuestMode(enabled: boolean): void {
  if (enabled) sessionStorage.setItem(GUEST_KEY, "true");
  else sessionStorage.removeItem(GUEST_KEY);
}