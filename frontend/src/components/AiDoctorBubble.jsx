import React from "react";
import { Stethoscope, Volume2, Home, Pill, Siren, HelpCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { printTamilSlip, hasSlipContent } from "../lib/tamilSlip";

const URGENCY = {
  need_info: { en: "Need a few more details", ta: "இன்னும் சில விவரம் தேவை", cls: "bg-slate-100 text-slate-700" },
  routine: { en: "Home care is fine", ta: "வீட்டிலேயே கவனிக்கலாம்", cls: "bg-emerald-100 text-emerald-800" },
  see_doctor_soon: { en: "See a doctor soon", ta: "சீக்கிரம் டாக்டரை பாருங்க", cls: "bg-amber-100 text-amber-800" },
  emergency: { en: "Go to hospital now", ta: "உடனே மருத்துவமனைக்கு போங்க", cls: "bg-red-100 text-red-800" },
};

function Section({ icon: Icon, title, items, render, testid, tone = "text-teal-700" }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3" data-testid={testid}>
      <p className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${tone}`}>
        <Icon className="h-3.5 w-3.5" /> {title}
      </p>
      <ul className="mt-1.5 space-y-1">
        {items.map((it, i) => (
          <li key={i} className="text-sm text-slate-700 leading-snug">• {render(it)}</li>
        ))}
      </ul>
    </div>
  );
}

export default function AiDoctorBubble({ msg, view, onReplay, active, time }) {
  const ta = view === "patient";
  const a = msg.advice || {};
  const u = URGENCY[a.urgency] || URGENCY.routine;
  const pick = (it) => (ta ? it.ta : it.en);
  return (
    <div className="flex justify-end bubble-in">
      <div
        data-testid="message-bubble-ai-doctor"
        className={`max-w-[92%] sm:max-w-[76%] rounded-2xl border-2 bg-white p-4 sm:p-5 shadow-md ${
          a.urgency === "emergency" ? "border-red-400" : "border-teal-500"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            <Stethoscope className="h-3 w-3" /> AI மருத்துவர் · AI Doctor
          </span>
          <span data-testid="ai-doctor-urgency" className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${u.cls}`}>
            {ta ? u.ta : u.en}
          </span>
        </div>

        {ta ? (
          <p className="font-tamil text-xl sm:text-2xl leading-relaxed text-slate-900">{msg.tamil}</p>
        ) : (
          <>
            <p className="text-base font-medium text-slate-900">{msg.english}</p>
            <p className="mt-2 font-tamil text-sm text-teal-800 border-l-2 border-teal-400 pl-3">{msg.tamil}</p>
          </>
        )}

        <div className={ta ? "font-tamil" : ""}>
          <Section icon={HelpCircle} title={ta ? "கேள்விகள்" : "Questions"} items={a.followup_questions} render={pick} testid="ai-doctor-questions" />
          <Section icon={Home} title={ta ? "வீட்டு பராமரிப்பு" : "Home care"} items={a.home_care} render={pick} testid="ai-doctor-home-care" />
          <Section
            icon={Pill}
            title={ta ? "மருந்து" : "Common medicines"}
            items={a.otc_medicines}
            render={(m) => `${m.name} ${m.dose} · ${m.timing_code}${m.food ? ` · ${m.food}` : ""}${ta && m.note_ta ? ` — ${m.note_ta}` : ""}`}
            testid="ai-doctor-medicines"
          />
          <Section
            icon={Siren}
            title={ta ? "உடனே மருத்துவமனை வாங்க, இருந்தால்" : "Go to hospital if"}
            items={a.warning_signs}
            render={pick}
            testid="ai-doctor-warnings"
            tone="text-red-700"
          />
        </div>

        <p className="mt-3 text-[11px] text-slate-600">
          Assistive AI advice, not a diagnosis. Please confirm with a licensed clinician.
        </p>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onReplay(msg)}
              data-testid="ai-doctor-replay-btn"
              className={`inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 ${active ? "speaker-active" : ""}`}
            >
              <Volume2 className={`h-4 w-4 ${active ? "animate-pulse" : ""}`} /> Replay
            </button>
            {hasSlipContent(msg) && (
              <button
                onClick={() => {
                  if (!printTamilSlip(msg)) toast.error("Allow pop-ups to print the slip");
                }}
                data-testid="ai-doctor-print-slip-btn"
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-600 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
              >
                <Printer className="h-4 w-4" /> <span className="font-tamil">தமிழ் குறிப்பு</span> · Print slip
              </button>
            )}
          </div>
          <span className="text-[10px] text-slate-400">{time}</span>
        </div>
      </div>
    </div>
  );
}
