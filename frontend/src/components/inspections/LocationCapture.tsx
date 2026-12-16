"use client";

import React, { useState } from "react";
import { AlertTriangle, Crosshair, MapPin } from "lucide-react";

interface LocationCaptureProps {
  treeLatitude?: number | null;
  treeLongitude?: number | null;
  gpsLatitude?: number | null;
  gpsLongitude?: number | null;
  gpsAccuracyM?: number | null;
  gpsDiscrepancyM?: number | null;
  gpsDiscrepancyReason: string;
  thresholdM?: number;
  readOnly: boolean;
  onCaptureGps: (coords: { latitude: number; longitude: number; accuracyM?: number }) => void;
  onDiscrepancyReasonChange: (reason: string) => void;
}

export function LocationCapture({
  treeLatitude,
  treeLongitude,
  gpsLatitude,
  gpsLongitude,
  gpsAccuracyM,
  gpsDiscrepancyM,
  gpsDiscrepancyReason,
  thresholdM = 50,
  readOnly,
  onCaptureGps,
  onDiscrepancyReasonChange,
}: LocationCaptureProps) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [manualLat, setManualLat] = useState(gpsLatitude != null ? String(gpsLatitude) : "");
  const [manualLng, setManualLng] = useState(gpsLongitude != null ? String(gpsLongitude) : "");

  const handleBrowserGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Device GPS API unavailable; enter verified field coordinates below.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Number(pos.coords.accuracy.toFixed(1));
        setManualLat(String(lat));
        setManualLng(String(lng));
        onCaptureGps({ latitude: lat, longitude: lng, accuracyM: acc });
      },
      (err) => {
        setLocating(false);
        setGeoError(err.message || "Unable to read GPS coordinates; verify location permission.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleApplyManual = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setGeoError("Enter valid WGS84 latitude and longitude values.");
      return;
    }
    setGeoError(null);
    onCaptureGps({ latitude: lat, longitude: lng });
  };

  const hasDiscrepancy = gpsDiscrepancyM != null && gpsDiscrepancyM > thresholdM;

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0e2219]">
            1. Field Location Verification (GPS)
          </h2>
          <p className="text-xs text-[#55645c]">
            Verify physical presence at the tree before finalizing observations.
            {treeLatitude != null && treeLongitude != null
              ? ` Census reference: ${treeLatitude.toFixed(5)}, ${treeLongitude.toFixed(5)}.`
              : ""}
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={handleBrowserGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-50 min-h-[40px]"
          >
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            {locating ? "Acquiring GPS..." : "Capture Device GPS"}
          </button>
        )}
      </div>

      {geoError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {geoError}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Captured Latitude
          </label>
          <input
            type="number"
            step="0.000001"
            disabled={readOnly}
            value={manualLat}
            onChange={(e) => setManualLat(e.target.value)}
            placeholder="12.971600"
            className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 font-mono text-xs text-[#0e2219]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Captured Longitude
          </label>
          <input
            type="number"
            step="0.000001"
            disabled={readOnly}
            value={manualLng}
            onChange={(e) => setManualLng(e.target.value)}
            placeholder="77.594600"
            className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 font-mono text-xs text-[#0e2219]"
          />
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={handleApplyManual}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[38px]"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Verify Coordinates
          </button>
        )}
      </div>

      {gpsLatitude != null && gpsLongitude != null && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#3f4e46]">
          <span className="font-mono">
            Recorded: {gpsLatitude.toFixed(6)}, {gpsLongitude.toFixed(6)}
          </span>
          {gpsAccuracyM != null && <span>Accuracy: ±{gpsAccuracyM} m</span>}
          {gpsDiscrepancyM != null && (
            <span className="font-medium tabular-nums">
              Offset from census pin: {gpsDiscrepancyM} m
            </span>
          )}
        </div>
      )}

      {hasDiscrepancy && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
          <div className="flex items-start gap-2 text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold">
                Coordinate discrepancy detected ({gpsDiscrepancyM} m exceeds {thresholdM} m threshold)
              </p>
              <p className="mt-0.5 text-amber-800">
                Record why your field GPS differs from the mapped census pin before final submission.
              </p>
            </div>
          </div>
          <textarea
            rows={2}
            disabled={readOnly}
            value={gpsDiscrepancyReason}
            onChange={(e) => onDiscrepancyReasonChange(e.target.value)}
            placeholder="e.g., Original census coordinate snapped to ward median; tree verified on west footpath."
            className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-[#1d2924]"
          />
        </div>
      )}
    </section>
  );
}
