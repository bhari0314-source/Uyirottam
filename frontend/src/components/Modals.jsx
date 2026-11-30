import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import {
  Sun,
  SunMedium,
  Moon,
  Volume2,
  HelpCircle,
  History,
  Plus,
  Trash2,
  AlertOctagon,
  Pill,
} from "lucide-react";

// ---------- Dosage Verification ----------
export function DosageVerifyModal({ open, onOpenChange, medications = [], onSpeak }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-lg" data-testid="dosage-verify-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            <Pill className="h-5 w-5 text-teal-600" />
            <span className="font-tamil">என் மருந்துகள்</span> · Verify My Medicines
          </DialogTitle>
          <DialogDescription>
            Tap the speaker to hear each timing in Tamil.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {medications.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-6">No medicines prescribed yet.</p>
          )}
          {medications.map((m, i) => {
            const parts = (m.timing_code || "").split("-");
            const sos = (m.timing_code || "").toUpperCase() === "SOS";
            const slots = [
              { on: parts[0] === "1", Icon: Sun, color: "text-amber-500", ta: "காலை", en: "Morning" },
              { on: parts[1] === "1", Icon: SunMedium, color: "text-orange-500", ta: "மதியம்", en: "Noon" },
              { on: parts[2] === "1", Icon: Moon, color: "text-indigo-500", ta: "இரவு", en: "Night" },
            ];
            return (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">
                    {m.name} <span className="text-teal-600">{m.dose}</span>
                  </p>
                  <button
                    onClick={() => onSpeak(`${m.name} ${m.dose}. ${m.note_ta}`)}
                    data-testid={`dosage-speak-${i}`}
                    className="grid h-9 w-9 place-items-center rounded-full bg-teal-600 text-white hover:bg-teal-500"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  {sos ? (
                    <div className="flex flex-col items-center gap-1 rounded-lg border-2 border-rose-300 bg-rose-50 px-4 py-2">
                      <AlertOctagon className="h-7 w-7 text-rose-500" />
                      <span className="font-tamil text-xs text-rose-700">தேவைப்பட்டா</span>
                    </div>
                  ) : (
                    slots.map((s, j) => (
                      <div
                        key={j}
                        className={`flex flex-col items-center gap-1 rounded-lg border-2 px-4 py-2 ${
                          s.on ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-white opacity-40"
                        }`}
                      >
                        <s.Icon className={`h-7 w-7 ${s.on ? s.color : "text-slate-300"}`} />
                        <span className="font-tamil text-xs text-slate-700">{s.ta}</span>
                      </div>
                    ))
                  )}
                  {m.food && (
                    <span className="ml-auto rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600">
                      {m.food}
                    </span>
                  )}
                </div>
                {m.note_ta && (
                  <p className="font-tamil mt-2 text-sm text-slate-600">{m.note_ta}</p>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Low-confidence Clarification ----------
export function ClarifyModal({ open, onOpenChange, clarify, onConfirm, onSpeakQuestion }) {
  const lc = clarify?.lc;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md" data-testid="clarify-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700">
            <HelpCircle className="h-5 w-5" /> Clarify · சரிபார்
          </DialogTitle>
          <DialogDescription>
            Low confidence (&lt;80%). Confirm before saving to the record.
          </DialogDescription>
        </DialogHeader>

        {lc && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <p className="font-tamil text-base text-amber-900">{lc.question_ta}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onSpeakQuestion(lc.question_ta)}
                className="mt-2 h-7 border-amber-300 text-amber-700 text-xs"
                data-testid="clarify-speak-btn"
              >
                <Volume2 className="h-3.5 w-3.5 mr-1" /> Play in Tamil
              </Button>
            </div>
            <div className="grid gap-2">
              {lc.options.map((opt, i) => (
                <Button
                  key={i}
                  onClick={() => onConfirm(opt)}
                  data-testid={`clarify-option-${i}`}
                  className="justify-start bg-teal-600 hover:bg-teal-500 text-white font-tamil text-base h-auto py-3"
                >
                  {opt}
                </Button>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ---------- History ----------
export function HistoryModal({ open, onOpenChange, items = [], currentId, onOpen, onNew, onDelete }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md" data-testid="history-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            <History className="h-5 w-5 text-teal-600" /> Saved Consultations
          </DialogTitle>
          <DialogDescription>Reopen a past consultation. These persist across refresh.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[55vh] overflow-y-auto">
          {items.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-6">No saved consultations yet.</p>
          )}
          {items.map((it) => (
            <div
              key={it.id}
              className={`flex items-center gap-2 rounded-xl border p-3 ${
                it.id === currentId ? "border-teal-400 bg-teal-50" : "border-slate-200 bg-white"
              }`}
            >
              <button
                onClick={() => onOpen(it.id)}
                data-testid={`history-item-${it.id}`}
                className="flex-1 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800 text-sm">{it.title}</span>
                  {it.emergency && <AlertOctagon className="h-3.5 w-3.5 text-red-500" />}
                </div>
                <span className="text-xs text-slate-400">
                  {it.message_count} messages · {new Date(it.updated_at).toLocaleString()}
                </span>
              </button>
              <button
                onClick={() => onDelete(it.id)}
                data-testid={`history-delete-${it.id}`}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button onClick={onNew} className="w-full bg-teal-600 hover:bg-teal-500 text-white" data-testid="history-new-btn">
            <Plus className="h-4 w-4 mr-2" /> New Consultation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
