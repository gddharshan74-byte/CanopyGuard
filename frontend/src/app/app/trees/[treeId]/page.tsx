"use client";

import React, { Suspense } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TreeProfileView } from "@/components/trees/TreeProfileView";

function AppTreeProfileContent() {
  const params = useParams<{ treeId: string }>();
  const treeId = params?.treeId || "";

  return (
    <AppShell
      title="Tree Profile"
      hideDefaultHeader
      breadcrumbs={[
        { label: "CanopyGuard", href: "/" },
        { label: "Tree Explorer", href: "/trees" },
        { label: treeId.slice(0, 8) },
      ]}
    >
      <TreeProfileView treeId={treeId} />
    </AppShell>
  );
}

export default function AppTreeProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm">Loading tree profile...</div>
      }
    >
      <AppTreeProfileContent />
    </Suspense>
  );
}
