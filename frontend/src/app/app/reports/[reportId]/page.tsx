"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { CaseDetailHeader } from "@/components/cases/CaseDetailHeader";
import { CaseEvidencePanel } from "@/components/cases/CaseEvidencePanel";
import { CaseAssignmentPanel } from "@/components/cases/CaseAssignmentPanel";
import { InspectionStatusPanel } from "@/components/cases/InspectionStatusPanel";
import { RiskSummary } from "@/components/cases/RiskSummary";
import { OfficerDecisionPanel } from "@/components/cases/OfficerDecisionPanel";
import { CaseTimeline } from "@/components/cases/CaseTimeline";
import {
  CardSkeleton,
  SectionErrorState,
  SectionRestrictedState,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { caseService } from "@/services/caseService";

function CaseDetailContent() {
  const params = useParams<{ reportId: string }>();
  const reportId = params?.reportId || "";
  const queryClient = useQueryClient();
  const { token, userRole } = useAuthSession();
  const [actionError, setActionError] = useState<string | null>(null);

  const isAuthorised =
    userRole === "coordinator" || userRole === "inspector" || userRole === "admin";
  const canCoordinate = userRole === "coordinator" || userRole === "admin";

  const detailQuery = useQuery({
    queryKey: ["case-detail", reportId, userRole],
    queryFn: () => caseService.getDetail(reportId),
    enabled: Boolean(token && isAuthorised && reportId),
  });

  const activityQuery = useQuery({
    queryKey: ["case-activity", reportId, userRole],
    queryFn: () => caseService.getActivity(reportId),
    enabled: Boolean(token && isAuthorised && reportId),
  });

  const inspectorsQuery = useQuery({
    queryKey: ["case-inspectors", userRole],
    queryFn: () => caseService.listInspectors(),
    enabled: Boolean(token && canCoordinate),
  });

  function invalidateCase() {
    queryClient.invalidateQueries({ queryKey: ["case-detail", reportId] });
    queryClient.invalidateQueries({ queryKey: ["case-activity", reportId] });
    queryClient.invalidateQueries({ queryKey: ["cases-queue"] });
    queryClient.invalidateQueries({ queryKey: ["cases-overview"] });
  }

  async function runAction(fn: () => Promise<unknown>) {
    setActionError(null);
    try {
      await fn();
      invalidateCase();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    }
  }

  return (
    <AppShell
      title="Case Investigation"
      hideDefaultHeader
      breadcrumbs={[
        { label: "CanopyGuard", href: "/" },
        { label: "Case Management", href: "/app/reports" },
        { label: detailQuery.data?.reference_code || reportId.slice(0, 8) },
      ]}
    >
      {!token || !isAuthorised ? (
        <div className="space-y-4">
          <SectionRestrictedState reason="Case investigation requires Coordinator, Inspector, or Admin access." />
          <Link
            href="/login"
            className="inline-flex rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white"
          >
            Sign in →
          </Link>
        </div>
      ) : detailQuery.error ? (
        <SectionErrorState
          title="Unable to load case record"
          message={(detailQuery.error as Error).message}
          onRetry={() => detailQuery.refetch()}
        />
      ) : detailQuery.isLoading || !detailQuery.data ? (
        <div className="space-y-5">
          <CardSkeleton heightClass="h-44" />
          <CardSkeleton heightClass="h-96" />
        </div>
      ) : (
        <div className="space-y-6">
          {actionError && (
            <div
              role="alert"
              className="rounded-xl border border-[#b54747]/40 bg-[#b54747]/10 px-4 py-3 text-xs font-medium text-[#b54747]"
            >
              {actionError}
            </div>
          )}

          <CaseDetailHeader
            detail={detailQuery.data}
            canCoordinate={canCoordinate}
            onStatusChange={(st, reason) =>
              runAction(() => caseService.updateStatus(reportId, st, reason))
            }
          />

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2 space-y-6">
              <CaseEvidencePanel
                detail={detailQuery.data}
                canCoordinate={canCoordinate}
                onAddNote={(content) => runAction(() => caseService.addNote(reportId, content))}
                onRequestInfo={(msg) => runAction(() => caseService.requestInfo(reportId, msg))}
                onLinkTree={(tid) => runAction(() => caseService.linkTree(reportId, tid))}
                onDuplicateAction={(targetId, action) =>
                  runAction(() => caseService.reviewDuplicate(reportId, targetId, action))
                }
              />

              <CaseTimeline items={activityQuery.data ?? []} />
            </div>

            <div className="space-y-6">
              {canCoordinate && (
                <CaseAssignmentPanel
                  inspectors={inspectorsQuery.data ?? []}
                  defaultJurisdiction={detailQuery.data.ward_name}
                  onAssign={(payload) =>
                    runAction(() => caseService.assignInspection(reportId, payload))
                  }
                />
              )}

              <InspectionStatusPanel detail={detailQuery.data} />

              <RiskSummary detail={detailQuery.data} />

              <OfficerDecisionPanel
                detail={detailQuery.data}
                canCoordinate={canCoordinate}
                onRecordDecision={(payload) =>
                  runAction(() => caseService.recordDecision(reportId, payload))
                }
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CaseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading case investigation...
        </div>
      }
    >
      <CaseDetailContent />
    </Suspense>
  );
}
