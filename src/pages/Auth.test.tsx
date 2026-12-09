import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Auth from "./Auth";

const mocks = vi.hoisted(() => ({
  oauth: vi.fn(), getUser: vi.fn(), navigate: vi.fn(),
  auth: { user: null as null | { id: string }, loading: false, startGuest: vi.fn() },
}));
vi.mock("@/integrations/lovable/index", () => ({ lovable: { auth: { signInWithOAuth: mocks.oauth } } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("react-router-dom", async (original) => ({ ...await original<typeof import("react-router-dom")>(), useNavigate: () => mocks.navigate }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("Google sign-in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.user = null;
    mocks.auth.loading = false;
  });
  afterEach(cleanup);
  const start = () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Sign in with Google" }));
  };

  it("uses a public return URL and waits for full-page OAuth", async () => {
    mocks.oauth.mockResolvedValue({ redirected: true });
    start();
    await waitFor(() => expect(mocks.oauth).toHaveBeenCalledWith("google", { redirect_uri: `${window.location.origin}/auth` }));
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it("does not accept tokens when the session failed to establish", async () => {
    mocks.oauth.mockResolvedValue({ tokens: {}, error: null });
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    start();
    expect(await screen.findByRole("alert")).toHaveTextContent("Google sign-in did not complete");
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it("navigates after the popup has a verified user", async () => {
    mocks.oauth.mockResolvedValue({ error: null });
    mocks.getUser.mockResolvedValue({ data: { user: { id: "reader" } }, error: null });
    start();
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith("/", { replace: true }));
  });

  it("shows thrown network failures and allows retry", async () => {
    mocks.oauth.mockRejectedValue(new Error("Unable to connect to Google"));
    start();
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to connect to Google");
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  });

  it("leaves the public return page when the session is hydrated", async () => {
    mocks.auth.user = { id: "reader" };
    render(<MemoryRouter><Auth /></MemoryRouter>);
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith("/", { replace: true }));
  });

  it("opens guest mode without requesting authentication", () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Continue as Guest" }));
    expect(mocks.auth.startGuest).toHaveBeenCalledOnce();
    expect(mocks.oauth).not.toHaveBeenCalled();
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.navigate).toHaveBeenCalledWith("/", { replace: true });
  });
});