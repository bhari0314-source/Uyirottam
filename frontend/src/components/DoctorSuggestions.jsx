import React, { useState } from "react";
import { Sparkles, FlaskConical, Pill, ChevronDown, ChevronUp, CheckCircle2, X } from "lucide-react";
import { Button } from "./ui/button";

export default function DoctorSuggestions({ msg, onApply, onDismiss }) {
  const [open, setOpen] = useState(true);
  const c = msg?.clinician;
  if (!c) return null;
  const meds = c.medications || [];
  const labs = c.labs || [];
  return (
    <div data-testid="doctor-suggestions-panel" className="mb-4 rounded-2xl border border-indigo-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          onClick={() => setOpen((o) => !o)}
          data-testid="doctor-suggestions-toggle"
          className="flex items-center gap-2 text-sm font-semibold text-indigo-800"
        >
          <Sparkles className="h-4 w-4" /> AI suggestions for the doctor
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        <button onClick={onDismiss} data-testid="doctor-suggestions-dismiss" className="text-slate-400 hover:text-slate-600" title="Dismiss">
          <X className="h-4 w-4" />
        </button>
      </div>
      {open && (
        <div className="border-t border-indigo-100 px-4 py-3 text-sm text-slate-700">
          {c.likely_conditions?.length > 0 && (
            <p data-testid="doctor-suggestions-conditions">
              <span className="font-semibold text-slate-900">Likely: </span>
              {c.likely_conditions.join(", ")}
            </p>
          )}
          {labs.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5" data-testid="doctor-suggestions-labs">
              <FlaskConical className="h-4 w-4 mt-0.5 text-indigo-600" />
              <span><span className="font-semibold text-slate-900">Labs: </span>{labs.join(", ")}</span>
            </p>
          )}
          {meds.length > 0 && (
            <div className="mt-2" data-testid="doctor-suggestions-meds">
              {meds.map((m, i) => (
                <p key={i} className="flex items-start gap-1.5">
                  <Pill className="h-4 w-4 mt-0.5 text-indigo-600" />
                  {m.name} {m.dose} · {m.timing_code}{m.food ? ` · ${m.food}` : ""}
                </p>
              ))}
            </div>
          )}
          {c.notes && <p className="mt-2 text-xs text-slate-500">{c.notes}</p>}
          <div className="mt-3 flex items-center gap-2">
            {msg.applied ? (
              <span data-testid="doctor-suggestions-applied" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Added to Rx ticket
              </span>
            ) : (
              (labs.length > 0 || meds.length > 0) && (
                <Button size="sm" onClick={onApply} data-testid="doctor-suggestions-apply-btn" className="bg-indigo-600 hover:bg-indigo-500 text-white">
                  Add to Rx ticket
                </Button>
              )
            )}
            <span className="text-[11px] text-slate-600">Review before applying. The doctor decides.</span>
          </div>
        </div>
      )}
    </div>
  );
}
