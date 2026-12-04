import { Suspense } from "react";
import type { Metadata } from "next";
import AppShell from "@/components/AppShell";
import RootDocument from "@/components/RootDocument";
import PageLoader from "@/components/PageLoader";
import { ROOT_METADATA } from "@/config/metadata";
import { SessionDataProvider } from "@/contexts/SessionDataContext";
import { loadSession } from "@/server/loadSession";
import SessionGate from "./components/SessionGate";

export const metadata: Metadata = ROOT_METADATA;

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = loadSession();

  return (
    <RootDocument>
      <SessionDataProvider value={session.then(({ data }) => data)}>
        <AppShell>
          <Suspense fallback={<PageLoader />}>
            <SessionGate session={session}>{children}</SessionGate>
          </Suspense>
        </AppShell>
      </SessionDataProvider>
    </RootDocument>
  );
}
