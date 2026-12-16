"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, Navigation } from "lucide-react";
import type { InspectionDashboardResponse } from "@/types/inspections";

interface InspectionMapProps {
  mapFeatures?: InspectionDashboardResponse["map_features"];
}

export function InspectionMap({ mapFeatures }: InspectionMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [selectedProps, setSelectedProps] = useState<
    InspectionDashboardResponse["map_features"]["features"][number]["properties"] | null
  >(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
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
      zoom: 11.4,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapFeatures) return;

    const applyLayer = () => {
      const sourceId = "inspection-tasks-source";
      const layerId = "inspection-tasks-circles";

      const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(mapFeatures);
      } else {
        map.addSource(sourceId, { type: "geojson", data: mapFeatures });
        map.addLayer({
          id: layerId,
          type: "circle",
          source: sourceId,
          paint: {
            "circle-radius": 7,
            "circle-color": [
              "match",
              ["get", "status"],
              "in_progress",
              "#2e6f40",
              "awaiting_risk_assessment",
              "#b45309",
              "returned",
              "#b91c1c",
              "#143d2c",
            ],
            "circle-stroke-width": 2,
            "circle-stroke-color": "#ffffff",
          },
        });

        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });
        map.on("click", layerId, (e) => {
          const feature = e.features?.[0];
          if (!feature?.properties) return;
          const p = feature.properties;
          setSelectedProps({
            task_id: String(p.task_id ?? ""),
            task_reference: String(p.task_reference ?? ""),
            status: String(p.status ?? ""),
            priority: String(p.priority ?? "normal"),
            tree_id: p.tree_id ? String(p.tree_id) : null,
            external_tree_id: p.external_tree_id ? String(p.external_tree_id) : null,
            species_common: p.species_common ? String(p.species_common) : null,
            locality: p.locality ? String(p.locality) : null,
          });
        });
      }

      if (mapFeatures.features.length > 0) {
        const bounds = new maplibregl.LngLatBounds();
        for (const f of mapFeatures.features) {
          bounds.extend(f.geometry.coordinates);
        }
        map.fitBounds(bounds, { padding: 48, maxZoom: 14.5, duration: 400 });
      }
    };

    if (map.isStyleLoaded()) {
      applyLayer();
    } else {
      map.once("load", applyLayer);
    }
  }, [mapFeatures]);

  const featureCount = mapFeatures?.features.length ?? 0;

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce3dc] px-4 py-3">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-[#0e2219]">Field Route Map</h2>
            <p className="text-xs text-[#55645c]">
              {featureCount} mapped inspection stop{featureCount === 1 ? "" : "s"} (public locations only)
            </p>
          </div>
        </div>
        {selectedProps && (
          <div className="flex items-center gap-2 rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5 text-[#143d2c]" aria-hidden="true" />
            <span className="font-mono font-semibold text-[#0e2219]">{selectedProps.task_reference}</span>
            <span className="text-[#55645c]">{selectedProps.locality ?? ""}</span>
            <Link
              href={`/app/inspections/${selectedProps.task_id}`}
              className="ml-1 font-semibold text-[#143d2c] underline hover:text-[#2e6f40]"
            >
              Open
            </Link>
          </div>
        )}
      </div>

      <div ref={containerRef} className="h-[260px] w-full bg-[#eef2ec]" aria-label="Assigned field inspections map" />
    </section>
  );
}
