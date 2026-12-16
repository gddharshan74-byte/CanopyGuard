"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowUpRight, Layers, MapPin } from "lucide-react";
import type {
  EnvironmentalAttentionResponse,
  MapPreviewResponse,
} from "@/types/dashboard";
import { SectionErrorState } from "@/components/dashboard/DashboardShared";

interface TreeMapPreviewProps {
  data?: MapPreviewResponse;
  attentionData?: EnvironmentalAttentionResponse;
  locality: string;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

interface SelectedFeature {
  layer: string;
  title: string;
  subtitle: string;
  meta: string;
  href?: string;
}

export function TreeMapPreview({
  data,
  attentionData,
  locality,
  isLoading,
  error,
  onRetry,
}: TreeMapPreviewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [showTrees, setShowTrees] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [showInspections, setShowInspections] = useState(true);
  const [selected, setSelected] = useState<SelectedFeature | null>(null);

  // Initialize MapLibre instance once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center: [77.5946, 12.9716],
      zoom: 11.5,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync GeoJSON layers & viewport bounds when backend data updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data) return;

    const syncLayers = () => {
      const upsertSource = (id: string, fc: GeoJSON.FeatureCollection) => {
        const src = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
        if (src) {
          src.setData(fc);
          return false;
        }
        map.addSource(id, { type: "geojson", data: fc });
        return true;
      };

      const addedTrees = upsertSource("cc-trees", data.trees);
      if (addedTrees) {
        map.addLayer({
          id: "cc-trees-circle",
          type: "circle",
          source: "cc-trees",
          paint: {
            "circle-radius": 6.5,
            "circle-color": [
              "case",
              ["get", "is_simulated"],
              "#b7791f",
              "#2e6f40",
            ],
            "circle-stroke-width": 1.5,
            "circle-stroke-color": "#ffffff",
          },
        });

        map.on("click", "cc-trees-circle", (e) => {
          const feat = e.features?.[0];
          if (!feat) return;
          const p = feat.properties || {};
          setSelected({
            layer: "Tree Record",
            title: `${p.species_common || "Urban Tree"} (${p.external_tree_id || String(p.id).slice(0, 8)})`,
            subtitle: `${p.ward_name || "Bengaluru"}${p.locality ? ` · ${p.locality}` : ""}`,
            meta: `${p.provenance_type || "Registry"} · Health: ${p.health_status || "Not recorded"}`,
            href: `/trees/${p.id}`,
          });
        });
        map.on("mouseenter", "cc-trees-circle", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "cc-trees-circle", () => {
          map.getCanvas().style.cursor = "";
        });
      }

      const addedReports = upsertSource("cc-reports", data.reports);
      if (addedReports) {
        map.addLayer({
          id: "cc-reports-circle",
          type: "circle",
          source: "cc-reports",
          paint: {
            "circle-radius": 7.5,
            "circle-color": "#b54747",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#ffffff",
          },
        });
        map.on("click", "cc-reports-circle", (e) => {
          const feat = e.features?.[0];
          if (!feat) return;
          const p = feat.properties || {};
          setSelected({
            layer: "Citizen Report",
            title: `${p.reference_code} · ${String(p.category || "").replaceAll("_", " ")}`,
            subtitle: `${p.ward_name || "Bengaluru"} · Priority: ${p.priority}`,
            meta: `Status: ${p.status}`,
            href: "/app/reports",
          });
        });
      }

      const addedInsp = upsertSource("cc-inspections", data.inspections);
      if (addedInsp) {
        map.addLayer({
          id: "cc-inspections-ring",
          type: "circle",
          source: "cc-inspections",
          paint: {
            "circle-radius": 10,
            "circle-color": "rgba(56, 107, 138, 0.22)",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#386b8a",
          },
        });
        map.on("click", "cc-inspections-ring", (e) => {
          const feat = e.features?.[0];
          if (!feat) return;
          const p = feat.properties || {};
          setSelected({
            layer: "Field Inspection",
            title: `Inspection · Tree ${p.external_tree_id || String(p.tree_id).slice(0, 8)}`,
            subtitle: `${p.ward_name || "Bengaluru"}`,
            meta: p.risk_tier
              ? `Risk tier: ${String(p.risk_tier).toUpperCase()} (Score ${p.composite_risk_score})`
              : "Inspection recorded",
            href: `/app/inspections/${p.id}`,
          });
        });
      }

      if (map.getLayer("cc-trees-circle")) {
        map.setLayoutProperty("cc-trees-circle", "visibility", showTrees ? "visible" : "none");
      }
      if (map.getLayer("cc-reports-circle")) {
        map.setLayoutProperty("cc-reports-circle", "visibility", showReports ? "visible" : "none");
      }
      if (map.getLayer("cc-inspections-ring")) {
        map.setLayoutProperty(
          "cc-inspections-ring",
          "visibility",
          showInspections ? "visible" : "none"
        );
      }

      // Fit viewport to real features when available
      const allCoords: [number, number][] = [];
      for (const fc of [data.trees, data.reports, data.inspections]) {
        for (const f of fc.features) {
          if (f.geometry.type === "Point") {
            allCoords.push(f.geometry.coordinates as [number, number]);
          }
        }
      }
      if (allCoords.length === 1) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        map.flyTo({ center: allCoords[0], zoom: 14, duration: reduced ? 0 : 600 });
      } else if (allCoords.length > 1) {
        const bounds = new maplibregl.LngLatBounds(allCoords[0], allCoords[0]);
        for (const c of allCoords) bounds.extend(c);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: reduced ? 0 : 600 });
      }
    };

    if (map.isStyleLoaded()) {
      syncLayers();
    } else {
      map.once("load", syncLayers);
    }
  }, [data, showTrees, showReports, showInspections]);

  const treeCount = data?.trees.features.length ?? 0;
  const reportCount = data?.reports.features.length ?? 0;
  const inspCount = data?.inspections.features.length ?? 0;
  const attentionCount =
    attentionData?.localities.filter((l) => l.attention_signals.length > 0 || l.data_gaps.length > 0)
      .length ?? 0;

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#0e2219]">
              GIS Locality Preview{locality !== "all" ? ` · ${locality}` : " · Bengaluru"}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#55645c]">
            Spatial distribution from PostGIS records ({treeCount} trees, {reportCount} reported
            issues, {inspCount} inspections, {attentionCount} attention-flagged localities).
          </p>
        </div>

        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-[#f6f7f2] hover:bg-[#174b39] min-h-[38px]"
        >
          Open Full GIS Explorer
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error && (
        <div className="mt-4">
          <SectionErrorState
            title="Unable to load spatial preview"
            message={error.message}
            onRetry={onRetry}
          />
        </div>
      )}

      {/* Layer Controls & Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce3dc] bg-[#f6f7f2] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Layers
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showTrees}
              onChange={(e) => setShowTrees(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#2e6f40]"
            />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2e6f40]" aria-hidden="true" />
            <span>Official Trees</span>
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#b7791f] ml-1" aria-hidden="true" />
            <span>Demo Trees ({treeCount})</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showReports}
              onChange={(e) => setShowReports(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#b54747]"
            />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#b54747]" aria-hidden="true" />
            <span>Reported Issues ({reportCount})</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showInspections}
              onChange={(e) => setShowInspections(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#386b8a]"
            />
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#386b8a] bg-[#386b8a]/25"
              aria-hidden="true"
            />
            <span>Inspections ({inspCount})</span>
          </label>
        </div>

        {data?.access_scope === "public" && (
          <span className="text-[11px] text-[#55645c]">
            Sign in with staff credentials to overlay operational reports and inspections.
          </span>
        )}
      </div>

      {/* Map Container + Selected Marker Inspector */}
      <div className="mt-4 grid gap-4 lg:grid-cols-4">
        <div className="relative lg:col-span-3 h-[340px] sm:h-[390px] w-full overflow-hidden rounded-xl border border-[#dce3dc] bg-[#e7ece7]">
          <div
            ref={mapContainerRef}
            className="h-full w-full"
            aria-label="Interactive Bengaluru locality tree map preview"
          />
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#f6f7f2]/75 text-xs font-medium text-[#1d2924]">
              Loading spatial features...
            </div>
          )}
          {!isLoading && !error && treeCount === 0 && reportCount === 0 && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-lg border border-[#dce3dc] bg-white/95 px-3.5 py-2 text-xs text-[#55645c]">
              No mapped records match the current locality/provenance filter. Toggle simulated demo
              data or import an official census file in Data &amp; Provenance.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4 flex flex-col justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c]">
              Map Selection
            </p>
            {selected ? (
              <div className="mt-3">
                <span className="inline-block rounded bg-[#e7ece7] px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                  {selected.layer}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-[#0e2219]">{selected.title}</h3>
                <p className="mt-1 text-xs text-[#55645c]">{selected.subtitle}</p>
                <p className="mt-2 text-xs text-[#1d2924]">{selected.meta}</p>
                {selected.href && (
                  <Link
                    href={selected.href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2e6f40] hover:underline"
                  >
                    Open Record
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[#55645c]">
                Click any tree, report, or inspection marker on the map to inspect its provenance
                and navigate directly to the underlying record.
              </p>
            )}
          </div>

          {/* Accessible list summary for keyboard/screen-reader users */}
          <div className="mt-5 pt-4 border-t border-[#dce3dc]">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
              Mapped Locality Summary
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#1d2924] max-h-32 overflow-y-auto">
              {(data?.trees.features ?? []).slice(0, 5).map((f) => {
                const p = f.properties || {};
                return (
                  <li key={String(p.id)} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/trees/${p.id}`}
                      className="truncate text-[#174b39] hover:underline"
                    >
                      {String(p.external_tree_id || p.species_common || "Tree")} ·{" "}
                      {String(p.ward_name || "BLR")}
                    </Link>
                    <span className="shrink-0 font-mono text-[10px] text-[#55645c]">
                      {p.is_simulated ? "Demo" : "Official"}
                    </span>
                  </li>
                );
              })}
              {treeCount === 0 && <li className="text-[#55645c]">No trees in current filter.</li>}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
