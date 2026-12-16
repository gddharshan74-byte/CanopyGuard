"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, Table2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TreeExplorerHeader } from "@/components/trees/TreeExplorerHeader";
import { TreeSearch } from "@/components/trees/TreeSearch";
import { TreeFilters } from "@/components/trees/TreeFilters";
import { TreeTable } from "@/components/trees/TreeTable";
import { TreeCard } from "@/components/trees/TreeCard";
import { TreeComparePanel } from "@/components/trees/TreeComparePanel";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { treeService } from "@/services/treeService";
import type { TreeExplorerQueryParams } from "@/types/trees";

function readInitialParams(sp: URLSearchParams): TreeExplorerQueryParams {
  return {
    q: sp.get("q") || "",
    ward_name: sp.get("ward_name") || "all",
    locality: sp.get("locality") || "all",
    species: sp.get("species") || "all",
    native_status: sp.get("native_status") || "all",
    health_status: sp.get("health_status") || "all",
    has_health: sp.get("has_health") === "true" ? true : undefined,
    dataset_release_id: sp.get("dataset_release_id") || "all",
    include_simulated: sp.get("include_simulated") !== "false",
    report_status: sp.get("report_status") || "all",
    inspection_status: sp.get("inspection_status") || "all",
    maintenance_status: sp.get("maintenance_status") || "all",
    sort_by: sp.get("sort_by") || "created_at",
    sort_dir: sp.get("sort_dir") === "asc" ? "asc" : "desc",
    page: Math.max(1, Number(sp.get("page") || "1") || 1),
    page_size: 15,
  };
}

function TreeExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, userRole } = useAuthSession();

  const [filters, setFilters] = useState<TreeExplorerQueryParams>(() =>
    readInitialParams(new URLSearchParams(searchParams.toString()))
  );
  const [draftFilters, setDraftFilters] = useState<TreeExplorerQueryParams>(filters);
  const [searchInput, setSearchInput] = useState<string>(filters.q || "");
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  // Debounce search query -> filters.q
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.q === searchInput ? prev : { ...prev, q: searchInput, page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync URL query params for bookmarkable / cross-page state
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.q) next.set("q", filters.q);
    if (filters.ward_name && filters.ward_name !== "all") next.set("ward_name", filters.ward_name);
    if (filters.locality && filters.locality !== "all") next.set("locality", filters.locality);
    if (filters.species && filters.species !== "all") next.set("species", filters.species);
    if (filters.native_status && filters.native_status !== "all") next.set("native_status", filters.native_status);
    if (filters.health_status && filters.health_status !== "all") next.set("health_status", filters.health_status);
    if (filters.has_health) next.set("has_health", "true");
    if (filters.dataset_release_id && filters.dataset_release_id !== "all") {
      next.set("dataset_release_id", filters.dataset_release_id);
    }
    if (filters.include_simulated === false) next.set("include_simulated", "false");
    if (filters.report_status && filters.report_status !== "all") next.set("report_status", filters.report_status);
    if (filters.inspection_status && filters.inspection_status !== "all") {
      next.set("inspection_status", filters.inspection_status);
    }
    if (filters.maintenance_status && filters.maintenance_status !== "all") {
      next.set("maintenance_status", filters.maintenance_status);
    }
    if (filters.sort_by && filters.sort_by !== "created_at") next.set("sort_by", filters.sort_by);
    if (filters.sort_dir && filters.sort_dir !== "desc") next.set("sort_dir", filters.sort_dir);
    if (filters.page && filters.page > 1) next.set("page", String(filters.page));

    const qs = next.toString();
    router.replace(qs ? `/trees?${qs}` : "/trees", { scroll: false });
  }, [filters, router]);

  const explorerQuery = useQuery({
    queryKey: ["trees-explorer", filters],
    queryFn: () => treeService.explore(filters),
  });

  function updateImmediate(patch: Partial<TreeExplorerQueryParams>) {
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));
    setDraftFilters((prev) => ({ ...prev, ...patch, page: 1 }));
  }

  function handleClearAll() {
    const reset: TreeExplorerQueryParams = {
      q: "",
      ward_name: "all",
      locality: "all",
      species: "all",
      native_status: "all",
      health_status: "all",
      has_health: undefined,
      dataset_release_id: "all",
      include_simulated: true,
      min_height_m: undefined,
      max_height_m: undefined,
      min_girth_cm: undefined,
      max_girth_cm: undefined,
      report_status: "all",
      inspection_status: "all",
      maintenance_status: "all",
      sort_by: "created_at",
      sort_dir: "desc",
      page: 1,
      page_size: 15,
    };
    setSearchInput("");
    setDraftFilters(reset);
    setFilters(reset);
  }

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (filters.ward_name && filters.ward_name !== "all") {
      chips.push({
        key: "ward",
        label: `Ward: ${filters.ward_name}`,
        onRemove: () => updateImmediate({ ward_name: "all" }),
      });
    }
    if (filters.locality && filters.locality !== "all") {
      chips.push({
        key: "locality",
        label: `Locality: ${filters.locality}`,
        onRemove: () => updateImmediate({ locality: "all" }),
      });
    }
    if (filters.species && filters.species !== "all") {
      chips.push({
        key: "species",
        label: `Species: ${filters.species}`,
        onRemove: () => updateImmediate({ species: "all" }),
      });
    }
    if (filters.native_status && filters.native_status !== "all") {
      chips.push({
        key: "native",
        label: `Origin: ${filters.native_status}`,
        onRemove: () => updateImmediate({ native_status: "all" }),
      });
    }
    if (filters.health_status && filters.health_status !== "all") {
      chips.push({
        key: "health",
        label: `Health: ${filters.health_status}`,
        onRemove: () => updateImmediate({ health_status: "all" }),
      });
    }
    if (filters.has_health) {
      chips.push({
        key: "has_health",
        label: "Has health records",
        onRemove: () => updateImmediate({ has_health: undefined }),
      });
    }
    if (filters.report_status && filters.report_status !== "all") {
      chips.push({
        key: "report_status",
        label: `Reports: ${filters.report_status}`,
        onRemove: () => updateImmediate({ report_status: "all" }),
      });
    }
    if (filters.inspection_status && filters.inspection_status !== "all") {
      chips.push({
        key: "inspection_status",
        label: `Inspection: ${filters.inspection_status}`,
        onRemove: () => updateImmediate({ inspection_status: "all" }),
      });
    }
    if (filters.maintenance_status && filters.maintenance_status !== "all") {
      chips.push({
        key: "maintenance_status",
        label: `Maintenance: ${filters.maintenance_status}`,
        onRemove: () => updateImmediate({ maintenance_status: "all" }),
      });
    }
    if (filters.min_height_m !== undefined) {
      chips.push({
        key: "min_height_m",
        label: `Min height >= ${filters.min_height_m}m`,
        onRemove: () => updateImmediate({ min_height_m: undefined }),
      });
    }
    if (filters.min_girth_cm !== undefined) {
      chips.push({
        key: "min_girth_cm",
        label: `Min girth >= ${filters.min_girth_cm}cm`,
        onRemove: () => updateImmediate({ min_girth_cm: undefined }),
      });
    }
    if (filters.include_simulated === false) {
      chips.push({
        key: "official_only",
        label: "Official records only",
        onRemove: () => updateImmediate({ include_simulated: true }),
      });
    }
    return chips;
  }, [filters]);

  function handleSort(col: string) {
    setFilters((prev) => ({
      ...prev,
      sort_by: col,
      sort_dir: prev.sort_by === col && prev.sort_dir === "asc" ? "desc" : "asc",
      page: 1,
    }));
  }

  function handleToggleCompare(treeId: string) {
    setCompareIds((prev) =>
      prev.includes(treeId)
        ? prev.filter((id) => id !== treeId)
        : prev.length < 3
          ? [...prev, treeId]
          : prev
    );
  }

  async function handleExportCsv() {
    if (!token) return;
    setExporting(true);
    try {
      const url = treeService.getExportUrl(filters);
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = "canopyguard-trees-export.csv";
      a.click();
      URL.revokeObjectURL(objUrl);
    } catch {
      alert("Unable to export CSV. Please verify your session.");
    } finally {
      setExporting(false);
    }
  }

  const data = explorerQuery.data;

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f2] text-[#1d2924]">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <nav aria-label="Breadcrumb" className="font-mono uppercase tracking-[0.12em] text-[#55645c]">
            <Link href="/" className="hover:text-[#0e2219]">
              CanopyGuard
            </Link>{" "}
            / <span className="text-[#0e2219] font-medium">Tree Explorer</span>
          </nav>

          {userRole && (
            <Link href="/app/overview" className="font-semibold text-[#2e6f40] hover:underline">
              ← Back to Command Centre
            </Link>
          )}
        </div>

        <TreeExplorerHeader
          totalMatching={data?.pagination.total_items ?? 0}
          isFetching={explorerQuery.isFetching}
          filtersMeta={data?.available_filters}
          datasetReleaseId={filters.dataset_release_id || "all"}
          onDatasetReleaseChange={(val) => updateImmediate({ dataset_release_id: val })}
          locality={filters.ward_name || "all"}
          onLocalityChange={(val) => updateImmediate({ ward_name: val })}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced((v) => !v)}
          canExport={Boolean(token)}
          onExportCsv={handleExportCsv}
          exporting={exporting}
        />

        {/* Search + View Mode + Sort Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <TreeSearch value={searchInput} onChange={setSearchInput} />

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Sort trees by"
              value={`${filters.sort_by}:${filters.sort_dir}`}
              onChange={(e) => {
                const [by, dir] = e.target.value.split(":");
                setFilters((prev) => ({
                  ...prev,
                  sort_by: by,
                  sort_dir: dir as "asc" | "desc",
                  page: 1,
                }));
              }}
              className="rounded-xl border border-[#dce3dc] bg-white px-3 py-2.5 text-xs font-medium text-[#1d2924] min-h-[44px]"
            >
              <option value="created_at:desc">Sort: Most recent</option>
              <option value="external_tree_id:asc">Sort: Tree ID (A–Z)</option>
              <option value="species_common:asc">Sort: Species (A–Z)</option>
              <option value="ward_name:asc">Sort: Ward (A–Z)</option>
              <option value="height_m:desc">Sort: Height (High–Low)</option>
              <option value="girth_cm:desc">Sort: Girth (High–Low)</option>
            </select>

            <div className="inline-flex rounded-xl border border-[#dce3dc] bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium min-h-[34px] ${
                  viewMode === "table"
                    ? "bg-[#0e2219] text-white"
                    : "text-[#55645c] hover:text-[#0e2219]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium min-h-[34px] ${
                  viewMode === "cards"
                    ? "bg-[#0e2219] text-white"
                    : "text-[#55645c] hover:text-[#0e2219]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Cards
              </button>
            </div>
          </div>
        </div>

        <TreeFilters
          visible={showAdvanced}
          meta={data?.available_filters}
          draft={draftFilters}
          onDraftChange={(patch) => setDraftFilters((prev) => ({ ...prev, ...patch }))}
          onApply={() => setFilters({ ...draftFilters, q: searchInput, page: 1 })}
          onClearAll={handleClearAll}
          activeChips={activeChips}
        />

        <TreeComparePanel
          selectedIds={compareIds}
          onRemoveId={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
          onClear={() => setCompareIds([])}
        />

        {explorerQuery.error ? (
          <SectionErrorState
            title="Unable to load urban tree registry"
            message={(explorerQuery.error as Error).message}
            onRetry={() => explorerQuery.refetch()}
          />
        ) : explorerQuery.isLoading || !data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <CardSkeleton key={idx} heightClass="h-52" />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <SectionEmptyState
            title="No trees match your current search and filters"
            description="Try clearing active filters, enabling simulated demo seed records, or importing a Bengaluru tree census release."
            action={
              <button
                type="button"
                onClick={handleClearAll}
                className="rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white"
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <>
            {viewMode === "table" ? (
              <TreeTable
                trees={data.items}
                sortBy={filters.sort_by || "created_at"}
                sortDir={filters.sort_dir || "desc"}
                onSort={handleSort}
                selectedCompareIds={compareIds}
                onToggleCompare={handleToggleCompare}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((tree) => (
                  <TreeCard
                    key={tree.id}
                    tree={tree}
                    selectedForCompare={compareIds.includes(tree.id)}
                    disableCompare={!compareIds.includes(tree.id) && compareIds.length >= 3}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce3dc] bg-white px-4 py-3 text-xs text-[#55645c]">
              <span className="tabular-nums">
                Page {data.pagination.page} of {Math.max(1, data.pagination.total_pages)} ·{" "}
                {data.pagination.total_items.toLocaleString("en-IN")} total records
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={data.pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))
                  }
                  className="rounded-lg border border-[#dce3dc] px-3 py-1.5 font-medium text-[#1d2924] disabled:opacity-40 hover:bg-[#f6f7f2]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.pagination.page >= data.pagination.total_pages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))
                  }
                  className="rounded-lg border border-[#dce3dc] px-3 py-1.5 font-medium text-[#1d2924] disabled:opacity-40 hover:bg-[#f6f7f2]"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function TreesExplorerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading Tree Explorer...
        </div>
      }
    >
      <TreeExplorerContent />
    </Suspense>
  );
}
