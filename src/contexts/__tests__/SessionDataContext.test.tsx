import "@testing-library/jest-dom";
import { Suspense } from "react";
import { act, render, screen } from "@testing-library/react";
import {
  SessionData,
  SessionDataProvider,
  useSessionUserState,
} from "@/contexts/SessionDataContext";
import { getMockAdminUser } from "@/test/fixtures/accessPolicy";

const SESSION_DATA = {
  user: { ...getMockAdminUser(), token_user: null },
  userCollections: [],
  custodians: [],
  workgroups: [],
} as SessionData;

const UserState = () => {
  const { user, isPending } = useSessionUserState();
  if (isPending) return <>pending</>;
  return <>{user?.name ?? "signed out"}</>;
};

const renderWithSource = (
  value: SessionData | Promise<SessionData | null> | null,
) =>
  render(
    <Suspense fallback="fallback">
      <SessionDataProvider value={value}>
        <UserState />
      </SessionDataProvider>
    </Suspense>,
  );

const pendingSession = () => {
  let resolve: (data: SessionData | null) => void = () => {};
  const promise = new Promise<SessionData | null>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe("useSessionUserState", () => {
  it("reports pending without suspending while the session loads", async () => {
    const { promise } = pendingSession();

    await act(async () => {
      renderWithSource(promise);
    });

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.queryByText("fallback")).not.toBeInTheDocument();
  });

  it("fills in the user once the session resolves", async () => {
    const { promise, resolve } = pendingSession();

    await act(async () => {
      renderWithSource(promise);
    });
    await act(async () => resolve(SESSION_DATA));

    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.queryByText("fallback")).not.toBeInTheDocument();
  });

  it("reports a signed-out session that resolves to null", async () => {
    const { promise, resolve } = pendingSession();

    await act(async () => {
      renderWithSource(promise);
    });
    await act(async () => resolve(null));

    expect(screen.getByText("signed out")).toBeInTheDocument();
  });

  it("is never pending without a session promise", () => {
    renderWithSource(null);

    expect(screen.getByText("signed out")).toBeInTheDocument();
  });

  it("is never pending outside a provider", () => {
    render(<UserState />);

    expect(screen.getByText("signed out")).toBeInTheDocument();
  });
});
