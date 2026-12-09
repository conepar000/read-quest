import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";
import { AuthProvider, useAuth } from "./useAuth";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), onAuthStateChange: vi.fn(), unsubscribe: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: mocks } }));
afterEach(cleanup);

it("does not overwrite a new OAuth session with a stale initial read", async () => {
  let event: ((name: string, session: Session | null) => void) | undefined;
  let resolve: ((value: { data: { session: null } }) => void) | undefined;
  mocks.onAuthStateChange.mockImplementation((callback) => {
    event = callback;
    return { data: { subscription: { unsubscribe: mocks.unsubscribe } } };
  });
  mocks.getSession.mockReturnValue(new Promise((done) => { resolve = done; }));
  function Probe() {
    const { user } = useAuth();
    return <span>{user?.id ?? "signed-out"}</span>;
  }
  render(<AuthProvider><Probe /></AuthProvider>);
  act(() => event?.("SIGNED_IN", { user: { id: "google-reader" } } as Session));
  await act(async () => resolve?.({ data: { session: null } }));
  await waitFor(() => expect(screen.getByText("google-reader")).toBeInTheDocument());
});