import React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "./ui/sheet";
import { Button } from "./ui/button";
import {
  Sun,
  SunMedium,
  Moon,
  FlaskConical,
  Pill,
  Volume2,
  Printer,
  Send,
  Stethoscope,
  Hospital,
} from "lucide-react";
import { symptomIcon } from "../lib/icons";

function TimingIcons({ code }) {
  if (!code || code.toUpperCase() === "SOS") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-1 text-[11px] font-bold text-rose-700">
        SOS · தேவைப்பட்டா
      </span>
    );
  }
  const parts = code.split("-");
  const slots = [
    { on: parts[0] === "1", Icon: Sun, color: "text-amber-500", label: "காலை" },
    { on: parts[1] === "1", Icon: SunMedium, color: "text-orange-500", label: "மதியம்" },
    { on: parts[2] === "1", Icon: Moon, color: "text-indigo-500", label: "இரவு" },
  ];
  return (
    <div className="flex items-center gap-2">
      {slots.map((s, i) => (
        <div
          key={i}
          className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1 ${
            s.on ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-slate-50 opacity-40"
          }`}
        >
          <s.Icon className={`h-5 w-5 ${s.on ? s.color : "text-slate-400"}`} />
          <span className="font-tamil text-[10px] text-slate-600">{s.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function PrescriptionDrawer({ open, onOpenChange, ticket, emergency, onSpeak, onPrint, onVerify }) {
  const t = ticket || { symptoms: [], labs: [], medications: [] };
  const hasContent = t.symptoms?.length || t.labs?.length || t.medications?.length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md overflow-y-auto bg-white p-0"
        data-testid="prescription-drawer"
      >
        <SheetHeader className="sticky top-0 z-10 border-b border-slate-200 bg-slate-900 px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-white">
            <Hospital className="h-5 w-5 text-teal-400" />
            Hospital Portal Ticket
          </SheetTitle>
          <SheetDescription className="text-slate-400">
            Auto-extracted · Lab &amp; Pharmacy routing
            {emergency && (
              <span className="ml-2 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                URGENT
              </span>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="p-5 space-y-6">
          {!hasContent && (
            <p className="text-sm text-slate-500 text-center py-10">
              No clinical data extracted yet. Run a consultation or the <span className="font-semibold">Normal Consult</span> demo.
            </p>
          )}

          {/* Symptoms */}
          {t.symptoms?.length > 0 && (
            <section>
              <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Stethoscope className="h-4 w-4" /> Symptoms
              </h4>
              <div className="flex flex-wrap gap-2" data-testid="ticket-symptoms">
                {t.symptoms.map((s, i) => {
                  const Icon = symptomIcon(s.icon);
                  return (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1.5 text-sm text-teal-800"
                    >
                      <Icon className="h-4 w-4" />
                      <span>
                        {s.label_en}
                        <span className="font-tamil text-xs text-teal-600 ml-1">{s.label_ta}</span>
                      </span>
                    </span>
                  );
                })}
              </div>
            </section>
          )}

          {/* Labs */}
          {t.labs?.length > 0 && (
            <section>
              <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <FlaskConical className="h-4 w-4" /> Lab Investigations
              </h4>
              <div className="space-y-2" data-testid="ticket-labs">
                {t.labs.map((lab, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded bg-indigo-100 text-indigo-600 text-xs font-bold">
                      {i + 1}
                    </span>
                    {lab}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Medications */}
          {t.medications?.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Pill className="h-4 w-4" /> Prescription (Rx)
                </h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onVerify}
                  data-testid="verify-medicines-btn"
                  className="h-7 text-xs border-teal-300 text-teal-700 hover:bg-teal-50"
                >
                  <Volume2 className="h-3.5 w-3.5 mr-1" />
                  <span className="font-tamil">மருந்து சரிபார்</span>
                </Button>
              </div>
              <div className="space-y-3" data-testid="ticket-medications">
                {t.medications.map((m, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {m.name} <span className="text-teal-600">{m.dose}</span>
                        </p>
                        {m.food && (
                          <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {m.food}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs text-slate-400">{m.timing_code}</span>
                    </div>
                    <div className="mt-2">
                      <TimingIcons code={m.timing_code} />
                    </div>
                    {m.note_ta && (
                      <p className="font-tamil mt-2 text-xs text-slate-500 border-t border-slate-100 pt-2">
                        {m.note_ta}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasContent && (
            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={onSpeak}
                data-testid="speak-ticket-tamil-btn"
                className="bg-teal-600 hover:bg-teal-500 text-white"
              >
                <Volume2 className="h-4 w-4 mr-2" />
                <span className="font-tamil">தமிழில் கேட்க</span>
                <span className="ml-1 text-xs opacity-80">(Play in Tamil)</span>
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={onPrint}
                  data-testid="print-ticket-btn"
                  className="flex-1 border-slate-300"
                >
                  <Printer className="h-4 w-4 mr-2" /> Print
                </Button>
                <Button
                  variant="outline"
                  disabled
                  className="flex-1 border-slate-300 text-slate-400"
                  title="Routed to Lab & Pharmacy (demo)"
                >
                  <Send className="h-4 w-4 mr-2" /> Sent to Lab
                </Button>
              </div>
            </div>
          )}

          <p className="text-[10px] text-slate-400 border-t border-slate-100 pt-3">
            Assistive prototype — not medical advice or a certified medical device. Clinical
            decisions must be confirmed by a licensed clinician.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
