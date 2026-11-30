import React, { useEffect, useRef } from "react";
import { Volume2, AlertTriangle, ShieldAlert, Languages, CheckCircle2, HelpCircle } from "lucide-react";
import { symptomIcon } from "../lib/icons";
import { Button } from "./ui/button";
import AiDoctorBubble from "./AiDoctorBubble";

function Tag({ label, icon }) {
  const Icon = symptomIcon(icon);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-1 text-xs font-semibold text-teal-800">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

function ConfidenceBadge({ value, dialect }) {
  const pct = Math.round((value || 0) * 100);
  const tone =
    pct >= 90 ? "bg-emerald-100 text-emerald-700" : pct >= 80 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${tone}`}>
      {pct}% {dialect ? `· ${dialect}` : "conf."}
    </span>
  );
}

function ReplayBtn({ onClick, active, dark }) {
  return (
    <button
      onClick={onClick}
      data-testid="replay-audio-btn"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
        dark
          ? "bg-teal-500/20 text-teal-200 hover:bg-teal-500/30"
          : "bg-teal-600 text-white hover:bg-teal-500"
      } ${active ? "speaker-active" : ""}`}
      title="Replay audio"
    >
      <Volume2 className={`h-4 w-4 ${active ? "animate-pulse" : ""}`} /> Replay
    </button>
  );
}

function Bubble({ msg, view, onReplay, speaking, onClarify }) {
  const isPatient = msg.role === "patient";
  const patientView = view === "patient";
  const critical = msg.emergency || msg.alerts?.some((a) => a.severity === "critical");

  if (msg.role === "ai_doctor")
    return <AiDoctorBubble msg={msg} view={view} onReplay={onReplay} active={speaking === msg.id} time={fmtTime(msg.ts)} />;

  // Patient bubble (left)
  if (isPatient) {
    return (
      <div className={`flex justify-start bubble-in`}>
        <div
          data-testid="message-bubble-patient"
          className={`max-w-[88%] sm:max-w-[72%] rounded-2xl border-2 p-4 sm:p-5 shadow-sm ${
            critical ? "border-red-300 bg-red-50" : "border-teal-200 bg-white"
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              நோயாளி · Patient
            </span>
            <ConfidenceBadge value={msg.confidence} dialect={msg.dialect} />
            {!patientView && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
          </div>

          {/* Tamil (big in patient view) */}
          <p
            className={`font-tamil text-slate-900 ${
              patientView ? "text-xl sm:text-2xl leading-relaxed" : "text-base"
            }`}
          >
            {renderWithFlags(msg.tamil, msg.lowConfidence)}
          </p>

          {/* English clinical translation */}
          {!patientView && msg.english && (
            <p className="mt-2 text-sm text-slate-600 border-l-2 border-teal-300 pl-3">
              {msg.english}
            </p>
          )}

          {msg.parsedNote && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700">
              <Languages className="h-3.5 w-3.5" /> {msg.parsedNote}
            </div>
          )}

          {msg.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {msg.tags.map((t, i) => (
                <Tag key={i} {...t} />
              ))}
            </div>
          )}

          {msg.alerts?.map((a, i) => (
            <AlertRow key={i} alert={a} />
          ))}

          {msg.lowConfidence?.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
              {msg.lowConfidence.map((lc, i) => (
                <div key={i} className="flex items-start gap-2">
                  <HelpCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-amber-800">
                      Uncertain:{" "}
                      <span className="rounded bg-amber-200 px-1 font-semibold underline decoration-amber-500 decoration-wavy">
                        {lc.word}
                      </span>
                    </p>
                    <Button
                      size="sm"
                      onClick={() => onClarify(msg, lc)}
                      data-testid="clarify-btn"
                      className="mt-2 h-7 bg-amber-500 hover:bg-amber-600 text-white text-xs"
                    >
                      Clarify / சரிபார்
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between">
            <ReplayBtn
              onClick={() => onReplay(msg)}
              active={speaking === msg.id}
            />
            <span className="text-[10px] text-slate-400">{fmtTime(msg.ts)}</span>
          </div>
        </div>
      </div>
    );
  }

  // Staff bubble (right)
  return (
    <div className="flex justify-end bubble-in">
      <div
        data-testid="message-bubble-staff"
        className="max-w-[88%] sm:max-w-[72%] rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-5 shadow-md text-white"
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-200">
            மருத்துவர் · Doctor
          </span>
          <ConfidenceBadge value={msg.confidence} />
        </div>

        {/* Patient view: big Tamil (what patient hears). Clinician view: doctor language text. */}
        {patientView ? (
          <p className="font-tamil text-xl sm:text-2xl leading-relaxed text-white">{msg.tamil}</p>
        ) : (
          <>
            <p className="text-base sm:text-lg font-medium text-white">{msg.originalText}</p>
            <p className="mt-2 font-tamil text-sm text-teal-200 border-l-2 border-teal-500 pl-3">
              {msg.tamil}
            </p>
          </>
        )}

        {msg.alerts?.map((a, i) => (
          <AlertRow key={i} alert={a} dark />
        ))}

        <div className="mt-3 flex items-center justify-between">
          <ReplayBtn onClick={() => onReplay(msg)} active={speaking === msg.id} dark />
          <span className="text-[10px] text-slate-500">{fmtTime(msg.ts)}</span>
        </div>
      </div>
    </div>
  );
}

function AlertRow({ alert, dark }) {
  const critical = alert.severity === "critical";
  const Icon = critical ? ShieldAlert : AlertTriangle;
  return (
    <div
      className={`mt-3 flex items-start gap-2 rounded-xl p-2.5 text-xs font-medium ${
        critical
          ? "bg-red-100 text-red-800 border border-red-300"
          : dark
          ? "bg-amber-400/15 text-amber-200 border border-amber-500/40"
          : "bg-amber-50 text-amber-800 border border-amber-300"
      }`}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
      <span>{alert.text}</span>
    </div>
  );
}

function renderWithFlags(text, lowConf) {
  if (!lowConf?.length) return text;
  let nodes = [text];
  lowConf.forEach((lc) => {
    nodes = nodes.flatMap((node) => {
      if (typeof node !== "string") return [node];
      const parts = node.split(lc.word);
      const out = [];
      parts.forEach((p, i) => {
        if (p) out.push(p);
        if (i < parts.length - 1)
          out.push(
            <mark
              key={`${lc.word}-${i}`}
              className="rounded bg-amber-200 px-1 text-amber-900 underline decoration-amber-500 decoration-wavy"
            >
              {lc.word}
            </mark>
          );
      });
      return out;
    });
  });
  return nodes;
}

function fmtTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function ChatFeed({ messages, view, onReplay, speaking, onClarify }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center" data-testid="empty-feed">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-teal-100 text-teal-600 mb-4">
          <Volume2 className="h-8 w-8" />
        </div>
        <h3 className="font-display text-lg font-semibold text-slate-700">
          Start a consultation
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Tap the mic to speak, or run a <span className="font-semibold text-teal-600">Demo Simulator</span> scenario above to see the live bilingual voice stream.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="chat-feed">
      {messages.map((m) => (
        <Bubble
          key={m.id}
          msg={m}
          view={view}
          onReplay={onReplay}
          speaking={speaking}
          onClarify={onClarify}
        />
      ))}
      <div ref={endRef} />
    </div>
  );
}
