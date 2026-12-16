"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TreeProfileView } from "@/components/trees/TreeProfileView";

function PublicTreeProfileContent() {
  const params = useParams<{ treeId: string }>();
  const treeId = params?.treeId || "";

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f2] text-[#1d2924]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-5">
        <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-[0.12em] text-[#55645c]">
          <Link href="/" className="hover:text-[#0e2219]">
            CanopyGuard
          </Link>{" "}
          /{" "}
          <Link href="/trees" className="hover:text-[#0e2219]">
            Tree Explorer
          </Link>{" "}
          / <span className="text-[#0e2219] font-medium">{treeId.slice(0, 8)}</span>
        </nav>

        <TreeProfileView treeId={treeId} />
      </main>
      <Footer />
    </div>
  );
}

export default function TreeProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading tree profile...
        </div>
      }
    >
      <PublicTreeProfileContent />
    </Suspense>
  );
}
