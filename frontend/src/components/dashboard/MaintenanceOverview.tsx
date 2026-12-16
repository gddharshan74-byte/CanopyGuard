"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Wrench } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MaintenanceAnalyticsResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
  SectionRestrictedState,
} from "@/components/dashboard/DashboardShared";

interface MaintenanceOverviewProps {
  data?: MaintenanceAnalyticsResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  page: number;
  onPageChange: (p: number) => void;
}

export function MaintenanceOverview({
  data,
  isLoading,
  error,
  onRetry,
  page,
  onPageChange,
}: MaintenanceOverviewProps) {
  if (error) {
    return (
      <SectionErrorState
        title="Unable to load maintenance overview"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !data) {
    return <CardSkeleton heightClass="h-80" />;
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Maintenance &amp; Verification
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Work Orders &amp; Field Interventions
          </h2>
        </div>

        <Link
          href="/app/work-orders"
          className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#174b39] hover:bg-[#f6f7f2]"
        >
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          Manage Work Orders
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {data.restricted || !data.summary ? (
        <SectionRestrictedState
          reason={
            data.restriction_reason ||
            "Maintenance work-order data requires Maintenance, Inspector, Coordinator, or Admin permissions."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Open Orders", value: data.summary.open },
              { label: "Assigned Work", value: data.summary.assigned },
              { label: "In Progress", value: data.summary.in_progress },
              { label: "Awaiting Verification", value: data.summary.awaiting_verification },
              { label: "Verified Completion", value: data.summary.verified },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5"
              >
                <p className="text-[11px] text-[#55645c]">{item.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0e2219]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0e2219]">Work-Order Progress</h3>
              <p className="text-xs text-[#55645c]">
                Count of interventions across each operational stage
              </p>
              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.progress_chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fontSize: 10.5, fill: "#55645c" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#55645c" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        borderColor: "#dce3dc",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" name="Work orders" fill="#2e6f40" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0e2219]">
                Overdue Maintenance Tasks (&gt;{data.summary.overdue_threshold_days} days)
              </h3>
              <p className="text-xs text-[#55645c]">
                Open or in-progress orders exceeding SLA review threshold
              </p>

              {data.overdue_tasks.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  <div className="cg-table-region rounded-xl border border-[#dce3dc]">
                    <table className="w-full text-left text-xs">
                      <caption className="visually-hidden">Overdue maintenance tasks</caption>
                      <thead className="border-b border-[#dce3dc] bg-[#f6f7f2] font-mono text-[10px] uppercase text-[#55645c]">
                        <tr>
                          <th scope="col" className="px-3 py-2.5">Task</th>
                          <th scope="col" className="px-3 py-2.5">Locality</th>
                          <th scope="col" className="px-3 py-2.5">Age</th>
                          <th scope="col" className="px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#dce3dc]">
                        {data.overdue_tasks.map((task) => (
                          <tr key={task.id} className="hover:bg-[#f6f7f2]/70">
                            <th scope="row" className="px-3 py-2.5 font-medium text-[#0e2219]">
                              {task.title}
                            </th>
                            <td className="px-3 py-2.5 text-[#55645c]">{task.ward_name}</td>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-[#b54747]">
                              {task.days_open}d
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <Link
                                href={`/app/work-orders/${task.id}`}
                                className="font-semibold text-[#2e6f40] hover:underline"
                              >
                                Open
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {data.pagination.total_pages > 1 && (
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                        className="rounded border border-[#dce3dc] px-2.5 py-1 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={page >= data.pagination.total_pages}
                        onClick={() => onPageChange(page + 1)}
                        className="rounded border border-[#dce3dc] px-2.5 py-1 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-3">
                  <SectionEmptyState
                    title="No overdue maintenance tasks"
                    description={`All active work orders are within the ${data.summary.overdue_threshold_days}-day threshold, or no work orders are currently open.`}
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
