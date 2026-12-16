"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TreeHistory } from "@/components/trees/TreeHistory";
import { TreeTimeline } from "@/components/trees/TreeTimeline";
import { CardSkeleton, SectionErrorState } from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { treeService } from "@/services/treeService";

function TreeHistoryContent() {
  const params = useParams<{ treeId: string }>();
  const treeId = params?.treeId || "";
  const { userRole } = useAuthSession();

  const treeQuery = useQuery({
    queryKey: ["tree-detail", treeId],
    queryFn: () => treeService.getById(treeId),
    enabled: Boolean(treeId),
  });

  const historyQuery = useQuery({
    queryKey: ["tree-history", treeId, userRole ?? "public"],
    queryFn: () => treeService.getHistory(treeId),
    enabled: Boolean(treeId),
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f2] text-[#1d2924]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <nav aria-label="Breadcrumb" className="font-mono uppercase tracking-[0.12em] text-[#55645c]">
            <Link href="/trees" className="hover:text-[#0e2219]">
              Tree Explorer
            </Link>{" "}
            /{" "}
            <Link href={`/trees/${treeId}`} className="hover:text-[#0e2219]">
              {treeQuery.data?.external_tree_id || treeId.slice(0, 8)}
            </Link>{" "}
            / <span className="text-[#0e2219] font-medium">History</span>
          </nav>

          <Link
            href={`/trees/${treeId}`}
            className="font-semibold text-[#2e6f40] hover:underline"
          >
            ← Back to Tree Profile
          </Link>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2e6f40]">
            Immutable Census &amp; Event Ledger
          </p>
          <h1 className="mt-1 font-serif-display text-3xl font-medium text-[#0e2219]">
            Historical Record ·{" "}
            {treeQuery.data?.species_common || treeQuery.data?.external_tree_id || treeId.slice(0, 8)}
          </h1>
        </div>

        {historyQuery.error ? (
          <SectionErrorState
            title="Unable to load tree history"
            message={(historyQuery.error as Error).message}
            onRetry={() => historyQuery.refetch()}
          />
        ) : historyQuery.isLoading || !historyQuery.data ? (
          <CardSkeleton heightClass="h-80" />
        ) : (
          <div className="space-y-6">
            <TreeHistory snapshots={historyQuery.data.snapshots} />
            <TreeTimeline events={historyQuery.data.events} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function TreeHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading tree history...
        </div>
      }
    >
      <TreeHistoryContent />
    </Suspense>
  );
}
