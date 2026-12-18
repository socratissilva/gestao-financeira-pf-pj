"use client";

import PageHeader from "@/components/PageHeader/PageHeader";
import { Scale } from "lucide-react";

export default function CalendarioPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendário"
        description="Módulo de gestão de calendário"
      />

      <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="max-w-sm px-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
            <Scale className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Calendário
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            O módulo está em construção.
          </p>
        </div>
      </div>
    </div>
  );
}