import React from "react";
import { Button } from "./ui/button";
import { Stethoscope, Languages, VolumeX, HelpCircle, Siren, Sparkles } from "lucide-react";
import { DEMO_ORDER, SCENARIOS } from "../lib/demoData";

const ICONS = {
  normal_consult: Stethoscope,
  tanglish_input: Languages,
  noisy_opd: VolumeX,
  low_confidence: HelpCircle,
  emergency_triage: Siren,
};

const STYLES = {
  normal_consult: "border-teal-200 hover:bg-teal-50 text-teal-800",
  tanglish_input: "border-indigo-200 hover:bg-indigo-50 text-indigo-800",
  noisy_opd: "border-amber-200 hover:bg-amber-50 text-amber-800",
  low_confidence: "border-amber-200 hover:bg-amber-50 text-amber-800",
  emergency_triage: "border-red-200 hover:bg-red-50 text-red-700",
};

export default function DemoBar({ onRun, busy }) {
  return (
    <div
      className="sticky top-[132px] z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md"
      data-testid="demo-simulator-bar"
    >
      <div className="mx-auto max-w-7xl px-4 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0 pr-2 text-slate-500">
            <Sparkles className="h-4 w-4 text-teal-600" />
            <span className="text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
              Demo Simulator
            </span>
          </div>
          {DEMO_ORDER.map((id) => {
            const sc = SCENARIOS[id];
            const Icon = ICONS[id];
            return (
              <Button
                key={id}
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => onRun(id)}
                data-testid={`demo-${id}`}
                className={`shrink-0 bg-white ${STYLES[id]} font-medium`}
              >
                <Icon className="h-4 w-4 mr-1.5" />
                {sc.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
