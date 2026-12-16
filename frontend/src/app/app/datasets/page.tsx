"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface DatasetRelease {
  id: string;
  name: string;
  version: string;
  provenance_type: string;
  source_authority: string;
  source_format: string;
  archive_sha256?: string;
  record_count: number;
  valid_count: number;
  duplicate_count: number;
  invalid_count: number;
  is_simulated: boolean;
  created_at: string;
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<DatasetRelease[]>([]);
  const [name, setName] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [authority, setAuthority] = useState("KSRSAC / BBMP");
  const [isSimulated, setIsSimulated] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    apiFetch<DatasetRelease[]>("/datasets")
      .then(setDatasets)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load datasets"));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("name", name);
      form.append("version", version);
      form.append("source_authority", authority);
      form.append("is_simulated", String(isSimulated));
      await apiFetch("/datasets/ingest", { method: "POST", body: form });
      setName("");
      setFile(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ingestion failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppShell
      title="Datasets & Provenance Catalogue"
      subtitle="Ingest official KSRSAC/BBMP tree census archives (ZIP, KMZ, KML, GeoJSON, CSV) with SHA-256 verification."
    >
      {error && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}. <Link href="/login" className="font-semibold underline">Sign in as Coordinator/Admin</Link>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold">Ingest Tree Census Release</h2>
          <div>
            <label className="block text-xs font-medium">Dataset Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Bengaluru Tree Census 2026"
              className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium">Version</label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Source Authority</label>
              <input
                type="text"
                value={authority}
                onChange={(e) => setAuthority(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium">Archive / Spatial File</label>
            <input
              type="file"
              required
              accept=".zip,.kmz,.kml,.geojson,.json,.csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1 w-full text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isSimulated}
              onChange={(e) => setIsSimulated(e.target.checked)}
              className="h-4 w-4 accent-[#2e6f40]"
            />
            Mark as SIMULATED DEMO DATA
          </label>
          <button
            type="submit"
            disabled={uploading || !file}
            className="w-full rounded-lg bg-[#2e6f40] py-2.5 text-sm font-semibold text-white hover:bg-[#245932] disabled:opacity-50"
          >
            {uploading ? "Validating & Ingesting..." : "Ingest Dataset"}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {datasets.map((d) => (
            <div key={d.id} className="rounded-2xl border border-[#e2e0d8] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{d.name} (v{d.version})</h3>
                  <p className="text-xs text-[#52615a]">{d.source_authority} · {d.source_format.toUpperCase()}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    d.is_simulated ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {d.provenance_type}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                <div className="rounded bg-[#f6f5f0] p-2">Total: <strong>{d.record_count}</strong></div>
                <div className="rounded bg-[#f6f5f0] p-2">Valid: <strong>{d.valid_count}</strong></div>
                <div className="rounded bg-[#f6f5f0] p-2">Dupes: <strong>{d.duplicate_count}</strong></div>
                <div className="rounded bg-[#f6f5f0] p-2">Invalid: <strong>{d.invalid_count}</strong></div>
              </div>
              {d.archive_sha256 && (
                <p className="mt-2 font-mono text-[11px] text-[#52615a] truncate">
                  SHA-256: {d.archive_sha256}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
