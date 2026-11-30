import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Switch } from "./ui/switch";
import { Button } from "./ui/button";
import { Stethoscope, User, AlertOctagon, Activity, History, Plus } from "lucide-react";
import { PATIENT_DIALECTS, DOCTOR_LANGUAGES } from "../lib/demoData";

export default function Header({
  view,
  setView,
  doctorLang,
  setDoctorLang,
  patientDialect,
  setPatientDialect,
  emergency,
  setEmergency,
  aiAvailable,
  onNewConsult,
  onOpenHistory,
}) {
  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md ${
        emergency ? "bg-red-950/95 border-red-700" : "bg-slate-900/95 border-slate-800"
      } transition-colors`}
      data-testid="app-header"
    >
      <div className="mx-auto max-w-7xl px-4 py-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Title */}
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-500 text-white shadow-lg shadow-teal-900/40">
              <Activity className="h-6 w-6" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-none">
                <span className="font-tamil">உயிரோட்டம்</span>{" "}
                <span className="text-teal-400">| Uyirotam</span>
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                Clinical Voice Stream &amp; Smart Prescription Bridge
              </p>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${
                aiAvailable
                  ? "border-teal-700 bg-teal-950/60 text-teal-300"
                  : "border-slate-700 bg-slate-800/60 text-slate-400"
              }`}
              data-testid="ai-status-badge"
              title={aiAvailable ? "Live AI translation active" : "AI key not set — scripted demo only"}
            >
              <span
                className={`h-2 w-2 rounded-full ${aiAvailable ? "bg-teal-400" : "bg-slate-500"}`}
              />
              <span className="text-xs font-medium">{aiAvailable ? "AI Live" : "AI key not set"}</span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenHistory}
              className="text-slate-300 hover:text-white hover:bg-slate-800"
              data-testid="open-history-btn"
            >
              <History className="h-4 w-4 mr-1.5" /> History
            </Button>
            <Button
              size="sm"
              onClick={onNewConsult}
              className="bg-teal-600 hover:bg-teal-500 text-white"
              data-testid="new-consult-btn"
            >
              <Plus className="h-4 w-4 mr-1.5" /> New
            </Button>
          </div>
        </div>

        {/* Second row: languages, emergency, view toggle */}
        <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex flex-col">
              <label className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                Patient Language
              </label>
              <Select value={patientDialect} onValueChange={setPatientDialect}>
                <SelectTrigger
                  className="h-9 w-[210px] bg-slate-800 border-slate-700 text-slate-100 text-sm"
                  data-testid="patient-dialect-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
                  {PATIENT_DIALECTS.map((d) => (
                    <SelectItem key={d} value={d} className="font-tamil">
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col">
              <label className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                Doctor Language
              </label>
              <Select value={doctorLang} onValueChange={setDoctorLang}>
                <SelectTrigger
                  className="h-9 w-[150px] bg-slate-800 border-slate-700 text-slate-100 text-sm"
                  data-testid="doctor-language-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-slate-100">
                  {DOCTOR_LANGUAGES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div
              className={`flex items-center gap-2 rounded-xl border px-3 h-9 self-end ${
                emergency ? "border-red-500 bg-red-900/50" : "border-slate-700 bg-slate-800"
              }`}
            >
              <AlertOctagon className={`h-4 w-4 ${emergency ? "text-red-400" : "text-slate-400"}`} />
              <span className={`text-xs font-semibold ${emergency ? "text-red-200" : "text-slate-300"}`}>
                Emergency Triage
              </span>
              <Switch
                checked={emergency}
                onCheckedChange={setEmergency}
                data-testid="emergency-triage-toggle"
                className="data-[state=checked]:bg-red-500"
              />
            </div>
          </div>

          {/* View toggle */}
          <div
            className="flex items-center rounded-xl bg-slate-800 border border-slate-700 p-1 self-end"
            data-testid="view-toggle"
          >
            <button
              onClick={() => setView("patient")}
              data-testid="patient-view-toggle"
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "patient"
                  ? "bg-teal-600 text-white shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <User className="h-4 w-4" /> Patient View
            </button>
            <button
              onClick={() => setView("clinician")}
              data-testid="clinician-view-toggle"
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "clinician"
                  ? "bg-teal-600 text-white shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Stethoscope className="h-4 w-4" /> Clinician View
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
