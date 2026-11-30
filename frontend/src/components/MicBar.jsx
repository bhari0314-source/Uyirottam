import React, { useState } from "react";
import { Mic, MicOff, Send, User, Stethoscope, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

function Waveform({ active }) {
  const bars = Array.from({ length: 28 });
  return (
    <div className="flex items-center justify-center gap-[3px] h-10 w-full max-w-[220px]">
      {bars.map((_, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${active ? "bg-teal-500 wave-bar" : "bg-slate-300"}`}
          style={{
            height: active ? "100%" : "20%",
            animationDelay: `${(i % 14) * 0.06}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function MicBar({
  recording,
  onToggleRecord,
  listenRole,
  setListenRole,
  onManualSend,
  sttAvailable,
  aiBusy,
}) {
  const [text, setText] = useState("");

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    onManualSend(t, listenRole);
    setText("");
  };

  const patientSpeaking = listenRole === "patient";

  return (
    <div
      className="sticky bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md"
      data-testid="mic-bar"
    >
      <div className="mx-auto max-w-7xl px-4 py-3">
        {/* Role selector */}
        <div className="mb-2 flex items-center justify-center">
          <div className="flex items-center rounded-full bg-slate-100 border border-slate-200 p-1">
            <button
              onClick={() => setListenRole("patient")}
              data-testid="mic-role-patient"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                patientSpeaking ? "bg-teal-600 text-white" : "text-slate-500"
              }`}
            >
              <User className="h-3.5 w-3.5" /> Patient (தமிழ்)
            </button>
            <button
              onClick={() => setListenRole("staff")}
              data-testid="mic-role-staff"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                !patientSpeaking ? "bg-slate-900 text-white" : "text-slate-500"
              }`}
            >
              <Stethoscope className="h-3.5 w-3.5" /> Doctor
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Manual input fallback */}
          <div className="flex-1 flex items-center gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder={
                patientSpeaking ? "Type Tamil / Tanglish…" : "Type doctor's instruction…"
              }
              data-testid="manual-input"
              className={`h-11 bg-white border-slate-300 ${patientSpeaking ? "font-tamil" : ""}`}
            />
            <Button
              onClick={submit}
              disabled={aiBusy || !text.trim()}
              data-testid="manual-send-btn"
              className="h-11 bg-slate-800 hover:bg-slate-700 text-white shrink-0"
            >
              {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>

          {/* Waveform */}
          <div className="hidden sm:block">
            <Waveform active={recording} />
          </div>

          {/* Push-to-talk mic */}
          <button
            onClick={onToggleRecord}
            disabled={!sttAvailable}
            data-testid="mic-record-button"
            title={sttAvailable ? "Push to talk" : "Microphone not supported in this browser"}
            className={`relative grid h-16 w-16 shrink-0 place-items-center rounded-full text-white shadow-lg transition-transform active:scale-95 ${
              recording
                ? "bg-red-500 pulse-ring-red"
                : sttAvailable
                ? "bg-teal-600 hover:bg-teal-500 pulse-ring"
                : "bg-slate-400 cursor-not-allowed"
            }`}
          >
            {recording ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
          </button>
        </div>

        <p className="mt-2 text-center text-[11px] text-slate-400">
          {recording
            ? `Listening… ${patientSpeaking ? "பேசுங்க (Tamil)" : "Speak (English)"}`
            : sttAvailable
            ? "Push-to-talk, or type above. Audio plays on every message."
            : "Live mic unavailable in this browser — type above or use the Demo Simulator."}
        </p>
      </div>
    </div>
  );
}
