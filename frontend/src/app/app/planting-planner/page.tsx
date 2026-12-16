"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function PlantingPlannerPage() {
  const [corridorLengthM, setCorridorLengthM] = useState(500);
  const [spacingM, setSpacingM] = useState(8);
  const [survivalAssumptionPct, setSurvivalAssumptionPct] = useState(75);
  const [canopyDiameterM, setCanopyDiameterM] = useState(7);

  const grossSlots = Math.floor(corridorLengthM / Math.max(3, spacingM));
  const expectedSurviving = Math.round((grossSlots * survivalAssumptionPct) / 100);
  const projectedCrownSqM = Math.round(
    expectedSurviving * Math.PI * Math.pow(canopyDiameterM / 2, 2)
  );

  return (
    <AppShell
      title="Planting Feasibility & Scenario Planner"
      subtitle="Configurable planning estimator with transparent assumptions (not an official municipal allocation)."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-5">
          <h2 className="text-lg font-semibold">Corridor & Survival Assumptions</h2>

          <div>
            <label className="flex justify-between text-xs font-medium">
              <span>Eligible Road-Verge Length</span>
              <span className="font-mono">{corridorLengthM} m</span>
            </label>
            <input
              type="range"
              min="100"
              max="3000"
              step="50"
              value={corridorLengthM}
              onChange={(e) => setCorridorLengthM(Number(e.target.value))}
              className="mt-2 w-full accent-[#2e6f40]"
            />
          </div>

          <div>
            <label className="flex justify-between text-xs font-medium">
              <span>Pit Spacing (Utility & Sightline Safe)</span>
              <span className="font-mono">{spacingM} m</span>
            </label>
            <input
              type="range"
              min="5"
              max="15"
              step="1"
              value={spacingM}
              onChange={(e) => setSpacingM(Number(e.target.value))}
              className="mt-2 w-full accent-[#2e6f40]"
            />
          </div>

          <div>
            <label className="flex justify-between text-xs font-medium">
              <span>Assumed 24-Month Survival Rate</span>
              <span className="font-mono">{survivalAssumptionPct}%</span>
            </label>
            <input
              type="range"
              min="30"
              max="95"
              step="5"
              value={survivalAssumptionPct}
              onChange={(e) => setSurvivalAssumptionPct(Number(e.target.value))}
              className="mt-2 w-full accent-[#2e6f40]"
            />
          </div>

          <div>
            <label className="flex justify-between text-xs font-medium">
              <span>Target Mature Crown Diameter</span>
              <span className="font-mono">{canopyDiameterM} m</span>
            </label>
            <input
              type="range"
              min="4"
              max="14"
              step="1"
              value={canopyDiameterM}
              onChange={(e) => setCanopyDiameterM(Number(e.target.value))}
              className="mt-2 w-full accent-[#2e6f40]"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-5">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-[#52615a]">
            CONFIGURABLE PLANNING SCENARIO
          </span>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-[#f6f5f0] p-4">
              <p className="text-xs text-[#52615a]">Candidate Pits</p>
              <p className="mt-1 text-2xl font-semibold">{grossSlots}</p>
            </div>
            <div className="rounded-xl bg-[#f6f5f0] p-4">
              <p className="text-xs text-[#52615a]">Est. Surviving</p>
              <p className="mt-1 text-2xl font-semibold">{expectedSurviving}</p>
            </div>
            <div className="rounded-xl bg-[#f6f5f0] p-4">
              <p className="text-xs text-[#52615a]">Est. Mature Canopy</p>
              <p className="mt-1 text-2xl font-semibold">{projectedCrownSqM} m²</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#52615a]">
            Note: Underground utilities, footpath width (&gt;1.5m clear pedestrian zone), and
            overhead lines must be verified on-site before digging pits.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
