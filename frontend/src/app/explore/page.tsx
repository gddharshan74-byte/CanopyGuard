"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { apiFetch } from "@/lib/api";

interface TreeFeatureProps {
  id: string;
  external_tree_id?: string | null;
  species_common?: string | null;
  species_scientific?: string | null;
  ward_name?: string | null;
  locality?: string | null;
  height_m?: number | null;
  girth_cm?: number | null;
  canopy_diameter_m?: number | null;
  health_status?: string | null;
  provenance_type: string;
  dataset_name?: string | null;
  dataset_version?: string | null;
  is_simulated: boolean;
}

interface TreeFeatureCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    id: string;
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: TreeFeatureProps;
  }>;
}

interface SelectedTree {
  props: TreeFeatureProps;
  coordinates: [number, number];
}

function ExploreMapContent() {
  const searchParams = useSearchParams();
  const focusTreeId = searchParams.get("treeId");
  const initialWard = searchParams.get("ward_name") || "";
  const initialSim = searchParams.get("include_simulated") !== "false";

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [includeSimulated, setIncludeSimulated] = useState(initialSim);
  const [wardFilter, setWardFilter] = useState(initialWard);
  const [treeCount, setTreeCount] = useState<number | null>(null);
  const [selected, setSelected] = useState<SelectedTree | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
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
      zoom: 12,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadTrees() {
      try {
        setError(null);
        const qs = new URLSearchParams({
          include_simulated: String(includeSimulated),
          limit: "1000",
        });
        if (wardFilter.trim()) {
          qs.set("ward_name", wardFilter.trim());
        }
        const data = await apiFetch<TreeFeatureCollection>(`/map/trees?${qs.toString()}`);
        if (cancelled) return;
        setTreeCount(data.features.length);

        const map = mapRef.current;
        if (!map) return;

        const updateSource = () => {
          const existing = map.getSource("trees") as maplibregl.GeoJSONSource | undefined;
          if (existing) {
            existing.setData(data as GeoJSON.FeatureCollection);
          } else {
            map.addSource("trees", {
              type: "geojson",
              data: data as GeoJSON.FeatureCollection,
            });
            map.addLayer({
              id: "trees-circle",
              type: "circle",
              source: "trees",
              paint: {
                "circle-radius": 7,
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

            map.addSource("selected-tree", {
              type: "geojson",
              data: { type: "FeatureCollection", features: [] },
            });
            map.addLayer({
              id: "selected-tree-halo",
              type: "circle",
              source: "selected-tree",
              paint: {
                "circle-radius": 13,
                "circle-color": "rgba(198, 243, 92, 0.35)",
                "circle-stroke-width": 2.5,
                "circle-stroke-color": "#0e2219",
              },
            });

            map.on("click", "trees-circle", (e) => {
              const feat = e.features?.[0];
              if (!feat || feat.geometry.type !== "Point") return;
              const coords = feat.geometry.coordinates as [number, number];
              const props = feat.properties as unknown as TreeFeatureProps;
              setSelected({ props, coordinates: coords });
              const selSrc = map.getSource("selected-tree") as maplibregl.GeoJSONSource | undefined;
              if (selSrc) {
                selSrc.setData({
                  type: "FeatureCollection",
                  features: [
                    {
                      type: "Feature",
                      geometry: { type: "Point", coordinates: coords },
                      properties: {},
                    },
                  ],
                });
              }
            });

            map.on("mouseenter", "trees-circle", () => {
              map.getCanvas().style.cursor = "pointer";
            });
            map.on("mouseleave", "trees-circle", () => {
              map.getCanvas().style.cursor = "";
            });
          }

          // Focus tree from ?treeId= query param when returning from Tree Profile
          if (focusTreeId) {
            const match = data.features.find((f) => f.properties.id === focusTreeId);
            if (match) {
              setSelected({
                props: match.properties,
                coordinates: match.geometry.coordinates,
              });
              const selSrc = map.getSource("selected-tree") as maplibregl.GeoJSONSource | undefined;
              if (selSrc) {
                selSrc.setData({
                  type: "FeatureCollection",
                  features: [match as GeoJSON.Feature],
                });
              }
              const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              map.flyTo({
                center: match.geometry.coordinates,
                zoom: 16,
                duration: reduced ? 0 : 700,
              });
            }
          }
        };

        if (map.isStyleLoaded()) {
          updateSource();
        } else {
          map.once("load", updateSource);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load map trees");
        }
      }
    }
    loadTrees();
    return () => {
      cancelled = true;
    };
  }, [includeSimulated, wardFilter, focusTreeId]);

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#1d2924]">
      <Navbar />
      <main className="mx-auto max-w-[1440px] px-4 pt-24 pb-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2e6f40]">
              CANOPYGUARD / GIS TREE MAP
            </p>
            <h1 className="mt-1 font-serif-display text-3xl font-medium tracking-tight text-[#0e2219]">
              Bengaluru Urban Tree GIS Map
            </h1>
            <p className="mt-1 text-sm text-[#55645c]">
              Click any mapped tree to inspect census attributes and open its complete profile.{" "}
              {treeCount !== null ? `${treeCount} trees loaded.` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              aria-label="Filter map trees by ward"
              placeholder="Filter ward..."
              className="rounded-lg border border-[#dce3dc] bg-white px-3 py-2 text-xs text-[#1d2924]"
            />

            <label className="inline-flex items-center gap-2 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={includeSimulated}
                onChange={(e) => setIncludeSimulated(e.target.checked)}
                className="h-4 w-4 accent-[#2e6f40]"
              />
              Include SIMULATED DEMO DATA
            </label>

            <Link
              href={wardFilter ? `/trees?ward_name=${encodeURIComponent(wardFilter)}` : "/trees"}
              className="rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#174b39] hover:bg-[#e7ece7]"
            >
              Open Tree Explorer →
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Backend API unavailable ({error}). Start FastAPI on port 8000 to load live PostGIS tree
            records.
          </div>
        )}

        <div className="mt-6 grid gap-5 lg:grid-cols-4">
          <div
            ref={mapContainer}
            className="lg:col-span-3 h-[70vh] w-full overflow-hidden rounded-2xl border border-[#dce3dc] shadow-xs"
            aria-label="Interactive Bengaluru tree map"
          />

          <aside className="rounded-2xl border border-[#dce3dc] bg-white p-5 flex flex-col justify-between">
            {selected ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#2e6f40]">
                      {selected.props.external_tree_id || selected.props.id.slice(0, 8)}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                        selected.props.is_simulated
                          ? "bg-[#b7791f]/15 text-[#8a5812]"
                          : "bg-[#e7ece7] text-[#174b39]"
                      }`}
                    >
                      {selected.props.provenance_type}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#0e2219]">
                    {selected.props.species_common || "Urban Tree"}
                  </h2>
                  {selected.props.species_scientific && (
                    <p className="text-xs italic text-[#55645c]">
                      {selected.props.species_scientific}
                    </p>
                  )}
                </div>

                <dl className="space-y-2 text-xs border-t border-[#dce3dc] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#55645c]">Ward / Locality</dt>
                    <dd className="font-medium text-right">
                      {selected.props.ward_name || "—"}
                      {selected.props.locality ? ` · ${selected.props.locality}` : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#55645c]">Coordinates</dt>
                    <dd className="font-mono tabular-nums">
                      {selected.coordinates[1].toFixed(5)}, {selected.coordinates[0].toFixed(5)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#55645c]">Condition</dt>
                    <dd className="font-medium">
                      {selected.props.health_status || "Not recorded"}
                    </dd>
                  </div>
                  {selected.props.height_m != null && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#55645c]">Height / Girth</dt>
                      <dd className="font-medium tabular-nums">
                        {selected.props.height_m} m · {selected.props.girth_cm ?? "—"} cm
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#55645c]">Dataset Source</dt>
                    <dd className="text-right">
                      {selected.props.dataset_name || "Tree Registry"} (v
                      {selected.props.dataset_version || "—"})
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2 pt-3 border-t border-[#dce3dc]">
                  <Link
                    href={`/trees/${selected.props.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#174b39]"
                  >
                    View Complete Tree Profile
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/report?treeId=${encodeURIComponent(selected.props.id)}`}
                    className="flex w-full items-center justify-center rounded-lg border border-[#dce3dc] px-4 py-2 text-xs font-semibold text-[#174b39] hover:bg-[#f6f7f2]"
                  >
                    Report an Issue With This Tree
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#55645c] space-y-2">
                <MapPin className="h-5 w-5 text-[#2e6f40]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#0e2219]">Select a tree marker</p>
                <p className="leading-relaxed">
                  Click any tree point on the map to inspect its official census identity, species,
                  location, and navigate directly to its full profile.
                </p>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-[#dce3dc] text-[11px] text-[#55645c] space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2e6f40]" aria-hidden="true" />
                Official census tree
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b7791f]" aria-hidden="true" />
                Simulated demo seed
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function ExploreMapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading GIS Map...
        </div>
      }
    >
      <ExploreMapContent />
    </Suspense>
  );
}
