import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { VolumeX, X, FileText, Stethoscope } from "lucide-react";
import Header from "./Header";
import DoctorSuggestions from "./DoctorSuggestions";
import DemoBar from "./DemoBar";
import ChatFeed from "./ChatFeed";
import MicBar from "./MicBar";
import PrescriptionDrawer from "./PrescriptionDrawer";
import { DosageVerifyModal, ClarifyModal, HistoryModal } from "./Modals";
import { Button } from "./ui/button";
import {
  speak,
  stopSpeaking,
  playChime,
  langCode,
  createRecognition,
  sttSupported,
} from "../lib/speech";
import { makeMsg, SCENARIOS } from "../lib/demoData";
import * as apiLib from "../lib/api";

const EMPTY_TICKET = { symptoms: [], labs: [], medications: [] };
const LS_KEY = "uyirotam.consultId";

export default function UyirotamApp() {
  const [view, setView] = useState("clinician");
  const [doctorLang, setDoctorLang] = useState("English");
  const [patientDialect, setPatientDialect] = useState("Tamil (Regional)");
  const [emergency, setEmergency] = useState(false);

  const [messages, setMessages] = useState([]);
  const [ticket, setTicket] = useState(EMPTY_TICKET);

  const [aiAvailable, setAiAvailable] = useState(false);
  const [recording, setRecording] = useState(false);
  const [listenRole, setListenRole] = useState("patient");
  const [speakingId, setSpeakingId] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [doctorBusy, setDoctorBusy] = useState(false);
  const [noiseBanner, setNoiseBanner] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dosageOpen, setDosageOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clarify, setClarify] = useState(null);
  const [savedList, setSavedList] = useState([]);

  const consultId = useRef(null);
  const timers = useRef([]);
  const demoRun = useRef(0); // bumped to cancel a running scripted demo
  const recognitionRef = useRef(null);
  const hydrated = useRef(false);

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    demoRun.current += 1;
  };

  // ---- init ----
  useEffect(() => {
    apiLib.getAIStatus().then((r) => setAiAvailable(!!r.available)).catch(() => setAiAvailable(false));
    (async () => {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        try {
          const doc = await apiLib.getConsult(stored);
          consultId.current = doc.id;
          applyDoc(doc);
        } catch {
          localStorage.removeItem(LS_KEY);
        }
      }
      hydrated.current = true;
    })();
    return () => {
      clearTimers();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyDoc = (doc) => {
    setMessages(doc.messages || []);
    setTicket(doc.ticket || EMPTY_TICKET);
    setEmergency(!!doc.emergency);
    setDoctorLang(doc.doctor_language || "English");
    setPatientDialect(doc.patient_dialect || "Tamil (Regional)");
  };

  // ---- persistence (debounced, lazy-create) ----
  useEffect(() => {
    if (!hydrated.current) return;
    const hasContent =
      messages.length > 0 ||
      (ticket.medications?.length || ticket.labs?.length || ticket.symptoms?.length);
    if (!hasContent) return;
    const h = setTimeout(async () => {
      if (!consultId.current) {
        try {
          const doc = await apiLib.createConsult(null);
          consultId.current = doc.id;
          localStorage.setItem(LS_KEY, doc.id);
        } catch {
          return;
        }
      }
      apiLib
        .saveConsult(consultId.current, {
          messages,
          ticket,
          emergency,
          doctor_language: doctorLang,
          patient_dialect: patientDialect,
        })
        .catch(() => {});
    }, 800);
    return () => clearTimeout(h);
  }, [messages, ticket, emergency, doctorLang, patientDialect]);

  const newConsult = (notify = true) => {
    clearTimers();
    stopSpeaking();
    consultId.current = null;
    localStorage.removeItem(LS_KEY);
    setMessages([]);
    setTicket(EMPTY_TICKET);
    setEmergency(false);
    setNoiseBanner(false);
    hydrated.current = true;
    if (notify) toast.success("Started a new consultation");
  };

  // ---- audio playback (context-aware) ----
  const playbackFor = useCallback(
    (msg) => {
      if (view === "patient") return { text: msg.tamil || msg.originalText, code: "ta-IN" };
      if (msg.role === "patient")
        return { text: msg.english || msg.originalText, code: langCode(doctorLang) };
      return { text: msg.originalText || msg.english, code: langCode(doctorLang) };
    },
    [view, doctorLang]
  );

  const replay = useCallback(
    (msg) => {
      const { text, code } = playbackFor(msg);
      speak(text, code, {
        onStart: () => setSpeakingId(msg.id),
        onEnd: () => setSpeakingId(null),
      });
    },
    [playbackFor]
  );

  const addMessage = useCallback(
    (msg, { chime = false, autoSpeak = true } = {}) => {
      setMessages((prev) => [...prev, msg]);
      if (msg.emergency) setEmergency(true);
      if (chime) playChime();
      if (autoSpeak) {
        const { text, code } = (() => {
          if (view === "patient") return { text: msg.tamil || msg.originalText, code: "ta-IN" };
          if (msg.role === "patient")
            return { text: msg.english || msg.originalText, code: langCode(doctorLang) };
          return { text: msg.originalText || msg.english, code: langCode(doctorLang) };
        })();
        setTimeout(() => {
          speak(text, code, {
            onStart: () => setSpeakingId(msg.id),
            onEnd: () => setSpeakingId(null),
          });
        }, chime ? 450 : 150);
      }
    },
    [view, doctorLang]
  );

  // ---- demo simulator ----
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Resolves once the message that was just added has finished being spoken
  // (or after a safety cap, e.g. when the browser has no voice for the language).
  const waitForSpeech = (token) =>
    new Promise((resolve) => {
      const started = Date.now();
      const iv = setInterval(() => {
        const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
        const busy = !!synth && (synth.speaking || synth.pending);
        const age = Date.now() - started;
        // addMessage starts speaking after 150-450 ms, so don't judge "not busy" before ~900 ms.
        if (token !== demoRun.current || (age > 900 && !busy) || age > 20000) {
          clearInterval(iv);
          resolve();
        }
      }, 150);
    });

  const runDemo = async (id) => {
    const sc = SCENARIOS[id];
    if (!sc) return;
    clearTimers();
    stopSpeaking();
    const token = demoRun.current;

    if (sc.noise) {
      setNoiseBanner(true);
      toast.warning("High background noise detected");
      const t = setTimeout(() => setNoiseBanner(false), 7000);
      timers.current.push(t);
      return;
    }

    if (sc.emergency) setEmergency(true);
    setDemoBusy(true);

    const steps = sc.steps || [];
    if (steps.length) await sleep(steps[0].delay || 0);

    for (let i = 0; i < steps.length; i += 1) {
      if (token !== demoRun.current) return;
      const step = steps[i];
      if (step.ticket) {
        setTicket(step.ticket);
        toast.success("Hospital portal ticket generated", { description: "Lab + Pharmacy routed" });
      }
      if (step.msg) {
        const built = makeMsg(step.msg);
        addMessage(built, { chime: !!step.chime });
        if (built.lowConfidence?.length) {
          const lcStep = setTimeout(() => {
            setClarify({ lc: built.lowConfidence[0], msgOriginal: built });
          }, 900);
          timers.current.push(lcStep);
        }
      }
      // Next step starts only after this one has been spoken in full AND the
      // scripted gap has passed, so replies never cut the previous audio off.
      const minGap = i + 1 < steps.length ? Math.max(0, (steps[i + 1].delay || 0) - (step.delay || 0)) : 0;
      await Promise.all([sleep(minGap), waitForSpeech(token)]);
      if (token !== demoRun.current) return;
      await sleep(400);
    }

    if (token !== demoRun.current) return;
    await sleep(1000);
    if (token !== demoRun.current) return;
    setDemoBusy(false);
    if (steps.some((s) => s.ticket)) setDrawerOpen(true);
  };

  // ---- AI doctor ----
  const askDoctor = async (history) => {
    setDoctorBusy(true);
    try {
      const data = await apiLib.aiDoctor({
        history: history.map((m) => ({ role: m.role, text: m.english || m.originalText || m.tamil || "" })),
        doctor_language: doctorLang,
        patient_dialect: patientDialect,
        session_id: consultId.current,
      });
      if (!data.ok) {
        toast.error(data.message || "AI doctor failed");
        return;
      }
      addMessage(
        makeMsg({
          role: "ai_doctor",
          originalText: data.reply_en || "",
          english: data.reply_en || "",
          tamil: data.reply_ta || "",
          confidence: 1,
          emergency: data.urgency === "emergency",
          advice: {
            urgency: data.needs_more_info ? "need_info" : data.urgency,
            followup_questions: data.followup_questions || [],
            home_care: data.home_care || [],
            otc_medicines: data.otc_medicines || [],
            warning_signs: data.warning_signs || [],
          },
          clinician: data.clinician || null,
          applied: false,
          suggestDismissed: false,
        })
      );
    } catch {
      toast.error("Could not reach the AI doctor");
    } finally {
      setDoctorBusy(false);
    }
  };

  const latestSuggestion = [...messages]
    .reverse()
    .find((m) => m.role === "ai_doctor" && m.clinician && !m.suggestDismissed);

  const updateMsg = (id, patch) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const applySuggestion = (msg) => {
    const c = msg.clinician || {};
    setTicket((prev) => ({
      symptoms: prev.symptoms || [],
      labs: Array.from(new Set([...(prev.labs || []), ...(c.labs || [])])),
      medications: [...(prev.medications || []), ...(c.medications || [])],
    }));
    updateMsg(msg.id, { applied: true });
    toast.success("AI suggestions added to the Rx ticket");
    setDrawerOpen(true);
  };

  // ---- manual / live input via AI ----
  const processInput = async (text, role) => {
    if (!aiAvailable) {
      toast.error("AI key not set", {
        description: "Live translation is off. Use the Demo Simulator to see the full flow.",
      });
      // Still show the raw utterance so the stage demo isn't empty.
      addMessage(
        makeMsg({
          role,
          originalText: text,
          tamil: role === "patient" ? text : "",
          english: role === "staff" ? text : "",
          confidence: 0.5,
          dialect: role === "patient" ? patientDialect : "",
          parsedNote: "AI key not set — not translated",
        }),
        { autoSpeak: false }
      );
      return;
    }
    setAiBusy(true);
    try {
      const data = await apiLib.aiProcess({
        text,
        role,
        doctor_language: doctorLang,
        patient_dialect: patientDialect,
        session_id: consultId.current,
      });
      if (!data.ok) {
        toast.error(data.message || "AI processing failed");
        return;
      }
      const msg =
        role === "patient"
          ? makeMsg({
              role,
              originalText: text,
              tamil: data.patient_tamil || text,
              english: data.clinical_english || "",
              tags: (data.symptoms || []).map((s) => ({ label: s.label_en, icon: s.icon })),
              alerts: data.alerts || [],
              lowConfidence: data.low_confidence || [],
              confidence: data.confidence ?? 0.9,
              dialect: data.dialect || patientDialect,
              emergency: !!data.emergency,
            })
          : makeMsg({
              role,
              originalText: text,
              english: data.clinical_english || text,
              tamil: data.patient_tamil || "",
              alerts: data.alerts || [],
              confidence: data.confidence ?? 0.95,
              emergency: !!data.emergency,
            });

      addMessage(msg);
      if (role === "patient") askDoctor([...messages, msg]);

      // merge extracted orders into the ticket
      const labs = data.lab_orders || [];
      const meds = data.medications || [];
      const syms = (data.symptoms || []).map((s) => ({
        label_en: s.label_en,
        label_ta: s.label_ta,
        icon: s.icon,
      }));
      if (labs.length || meds.length || syms.length) {
        setTicket((prev) => ({
          symptoms: dedupe([...(prev.symptoms || []), ...syms], "label_en"),
          labs: Array.from(new Set([...(prev.labs || []), ...labs])),
          medications: [...(prev.medications || []), ...meds],
        }));
        if (labs.length || meds.length) {
          toast.success("Ticket updated from dictation");
          setDrawerOpen(true);
        }
      }
      if (msg.lowConfidence?.length) {
        setTimeout(() => setClarify({ lc: msg.lowConfidence[0], msgOriginal: msg }), 700);
      }
    } catch (e) {
      toast.error("Could not reach the AI service");
    } finally {
      setAiBusy(false);
    }
  };

  // ---- live mic ----
  const toggleRecord = () => {
    if (!sttSupported()) {
      toast.error("Live mic not supported in this browser");
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const code = listenRole === "patient" ? "ta-IN" : langCode(doctorLang);
    const rec = createRecognition(code);
    if (!rec) return;
    recognitionRef.current = rec;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) processInput(transcript, listenRole);
    };
    rec.onerror = () => {
      setRecording(false);
      toast.error("Mic error — try again or type instead");
    };
    rec.onend = () => setRecording(false);
    try {
      rec.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  // ---- clarify confirm ----
  const confirmClarify = (option) => {
    const original = clarify?.msgOriginal;
    if (original) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === original.id
            ? {
                ...m,
                lowConfidence: [],
                confidence: 0.97,
                english: m.english + ` (confirmed: ${option})`,
                tags: [...(m.tags || [])],
              }
            : m
        )
      );
    }
    toast.success(`Confirmed: ${option}`);
    setClarify(null);
  };

  // ---- speak full ticket in Tamil ----
  const speakTicket = () => {
    const meds = ticket.medications || [];
    const parts = ["உங்களோட மருந்து விவரம்."];
    meds.forEach((m) => parts.push(m.note_ta || `${m.name} ${m.dose}`));
    speak(parts.join(" "), "ta-IN", {
      onStart: () => setSpeakingId("ticket"),
      onEnd: () => setSpeakingId(null),
    });
  };

  // ---- print ----
  const printTicket = () => {
    const w = window.open("", "_blank", "width=720,height=900");
    if (!w) return;
    const esc = (s) =>
      String(s ?? "").replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
      );
    const meds = (ticket.medications || [])
      .map(
        (m) =>
          `<tr><td>${esc(m.name)} ${esc(m.dose)}</td><td>${esc(m.timing_code)}</td><td>${esc(m.food || "-")}</td><td>${esc(m.note_ta || "")}</td></tr>`
      )
      .join("");
    const labs = (ticket.labs || []).map((l) => `<li>${esc(l)}</li>`).join("");
    const syms = (ticket.symptoms || [])
      .map((s) => `${esc(s.label_en)} (${esc(s.label_ta)})`)
      .join(", ");
    w.document.write(`<html><head><title>Uyirotam Prescription</title>
      <style>body{font-family:sans-serif;padding:30px;color:#0f172a}h1{color:#0d9488}
      table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}
      .tag{background:#ccfbf1;padding:2px 8px;border-radius:6px}</style></head>
      <body><h1>உயிரோட்டம் | Uyirotam</h1>
      <p><b>Symptoms:</b> ${syms || "-"}</p>
      <h3>Lab Investigations</h3><ul>${labs || "<li>-</li>"}</ul>
      <h3>Prescription (Rx)</h3>
      <table><tr><th>Medicine</th><th>Timing</th><th>Food</th><th>Tamil</th></tr>${meds}</table>
      <p style="margin-top:24px;font-size:11px;color:#64748b">Assistive prototype — not medical advice. Confirm with a licensed clinician.</p>
      </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  // ---- history ----
  const openHistory = async () => {
    try {
      const list = await apiLib.listConsults();
      setSavedList(list);
    } catch {
      /* ignore */
    }
    setHistoryOpen(true);
  };

  const openConsult = async (id) => {
    try {
      const doc = await apiLib.getConsult(id);
      consultId.current = doc.id;
      localStorage.setItem(LS_KEY, doc.id);
      clearTimers();
      stopSpeaking();
      applyDoc(doc);
      setHistoryOpen(false);
      toast.success("Consultation reopened");
    } catch {
      toast.error("Could not open consultation");
    }
  };

  const removeConsult = async (id) => {
    await apiLib.deleteConsult(id).catch(() => {});
    setSavedList((prev) => prev.filter((x) => x.id !== id));
    if (id === consultId.current) newConsult(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        view={view}
        setView={setView}
        doctorLang={doctorLang}
        setDoctorLang={setDoctorLang}
        patientDialect={patientDialect}
        setPatientDialect={setPatientDialect}
        emergency={emergency}
        setEmergency={setEmergency}
        aiAvailable={aiAvailable}
        onNewConsult={() => newConsult(true)}
        onOpenHistory={openHistory}
      />

      <DemoBar onRun={runDemo} busy={demoBusy} />

      {/* Emergency banner */}
      {emergency && (
        <div className="bg-red-600 text-white" data-testid="emergency-banner">
          <div className="mx-auto max-w-7xl px-4 py-2 flex items-center justify-between">
            <p className="text-sm font-semibold flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
              </span>
              EMERGENCY TRIAGE ACTIVE · அவசர சிகிச்சை — priority dispatch tagged
            </p>
            <button onClick={() => setEmergency(false)} className="text-white/80 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Noise banner */}
      {noiseBanner && (
        <div className="bg-amber-400 text-amber-950" data-testid="noise-banner">
          <div className="mx-auto max-w-7xl px-4 py-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold flex items-center gap-2">
              <VolumeX className="h-4 w-4" />
              <span className="font-tamil">சத்தம் அதிகமாக உள்ளது, மைக் அருகே பேசவும்</span>
              <span className="opacity-80">· High background noise. Please speak closer to the mic.</span>
            </p>
            <button onClick={() => setNoiseBanner(false)} className="text-amber-900 hover:text-amber-950">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main feed */}
      <main
        className={`flex-1 ${view === "patient" ? "bg-teal-50/40" : "bg-slate-100"}`}
        data-testid="main-feed"
      >
        <div className="mx-auto max-w-4xl px-4 py-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-tamil">
                {view === "patient" ? "நோயாளி காட்சி" : "மருத்துவர் காட்சி"}
              </span>
              <span className="text-slate-300">·</span>
              <span>Live Voice Stream</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDrawerOpen(true)}
              data-testid="open-drawer-btn"
              className="border-teal-300 text-teal-700 hover:bg-teal-50"
            >
              <FileText className="h-4 w-4 mr-1.5" /> Clinical &amp; Rx Drawer
            </Button>
          </div>

          {view === "clinician" && latestSuggestion && (
            <DoctorSuggestions
              key={latestSuggestion.id}
              msg={latestSuggestion}
              onApply={() => applySuggestion(latestSuggestion)}
              onDismiss={() => updateMsg(latestSuggestion.id, { suggestDismissed: true })}
            />
          )}

          <ChatFeed
            messages={messages}
            view={view}
            onReplay={replay}
            speaking={speakingId}
            onClarify={(msg, lc) => setClarify({ lc, msgOriginal: msg })}
          />
          {doctorBusy && (
            <div data-testid="ai-doctor-thinking" className="mt-4 flex justify-end">
              <span className="inline-flex items-center gap-2 rounded-full bg-teal-100 px-3 py-1.5 text-xs font-semibold text-teal-800">
                <Stethoscope className="h-3.5 w-3.5 animate-pulse" />
                {view === "patient" ? "AI மருத்துவர் யோசிக்கிறார்…" : "AI Doctor is thinking…"}
              </span>
            </div>
          )}
        </div>
      </main>

      <MicBar
        recording={recording}
        onToggleRecord={toggleRecord}
        listenRole={listenRole}
        setListenRole={setListenRole}
        onManualSend={processInput}
        sttAvailable={sttSupported()}
        aiBusy={aiBusy || doctorBusy}
      />

      <PrescriptionDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        ticket={ticket}
        emergency={emergency}
        onSpeak={speakTicket}
        onPrint={printTicket}
        onVerify={() => {
          setDrawerOpen(false);
          setDosageOpen(true);
        }}
      />

      <DosageVerifyModal
        open={dosageOpen}
        onOpenChange={setDosageOpen}
        medications={ticket.medications || []}
        onSpeak={(t) => speak(t, "ta-IN")}
      />

      <ClarifyModal
        open={!!clarify}
        onOpenChange={(o) => !o && setClarify(null)}
        clarify={clarify}
        onConfirm={confirmClarify}
        onSpeakQuestion={(t) => speak(t, "ta-IN")}
      />

      <HistoryModal
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        items={savedList}
        currentId={consultId.current}
        onOpen={openConsult}
        onNew={() => {
          setHistoryOpen(false);
          newConsult(true);
        }}
        onDelete={removeConsult}
      />
    </div>
  );
}

function dedupe(arr, key) {
  const seen = new Set();
  return arr.filter((x) => {
    const k = x[key];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
