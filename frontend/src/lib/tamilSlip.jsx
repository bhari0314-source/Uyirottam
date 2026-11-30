import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Home, Pill, Siren, Sunrise, Sun, Moon, Utensils, Stethoscope } from "lucide-react";

const SLOTS = [
  { Icon: Sunrise, ta: "காலை" },
  { Icon: Sun, ta: "மதியம்" },
  { Icon: Moon, ta: "இரவு" },
];

const URGENCY_TA = {
  need_info: "இன்னும் சில விவரம் தேவை",
  routine: "வீட்டிலேயே கவனிக்கலாம்",
  see_doctor_soon: "சீக்கிரம் டாக்டரை பாருங்க",
  emergency: "உடனே மருத்துவமனைக்கு போங்க",
};

function Timing({ code, dose }) {
  if (!code || code.toUpperCase() === "SOS")
    return <span className="sos">தேவைப்படும் போது மட்டும்</span>;
  const parts = code.split("-");
  const slots = parts.length === 4 ? [...SLOTS, { Icon: Moon, ta: "தூங்கும் முன்" }] : SLOTS;
  return (
    <span className="slots">
      {slots.map(({ Icon, ta }, i) => {
        const on = parts[i] && parts[i] !== "0";
        return (
          <span key={ta} className={`slot ${on ? "on" : "off"}`}>
            <Icon size={34} />
            <b>{ta}</b>
            <small>{on ? dose || "✓" : "இல்லை"}</small>
          </span>
        );
      })}
    </span>
  );
}

const FOOD_TA = {
  "before food": "சாப்பாட்டுக்கு முன்",
  "after food": "சாப்பாட்டுக்கு பின்",
  "with food": "சாப்பாட்டுடன்",
  "empty stomach": "வெறும் வயிற்றில்",
};

function Slip({ msg }) {
  const a = msg.advice || {};
  return (
    <div className="slip">
      <header>
        <Stethoscope size={40} />
        <div>
          <h1>உயிரோட்டம் · உங்கள் மருத்துவ குறிப்பு</h1>
          <p>{new Date(msg.ts).toLocaleString("ta-IN")}</p>
        </div>
      </header>
      <div className={`urgency u-${a.urgency || "routine"}`}>{URGENCY_TA[a.urgency] || URGENCY_TA.routine}</div>
      {msg.tamil && <p className="reply">{msg.tamil}</p>}

      {a.home_care?.length > 0 && (
        <section>
          <h2><Home size={30} /> வீட்டில் செய்ய வேண்டியது</h2>
          <ul>{a.home_care.map((h, i) => <li key={i}>{h.ta}</li>)}</ul>
        </section>
      )}

      {a.otc_medicines?.length > 0 && (
        <section>
          <h2><Pill size={30} /> மருந்து</h2>
          {a.otc_medicines.map((m, i) => (
            <div key={i} className="med">
              <div className="medname">{m.name} <span>{m.dose}</span></div>
              <Timing code={m.timing_code} dose={m.dose} />
              {FOOD_TA[(m.food || "").toLowerCase()] && (
                <div className="food">
                  <Utensils size={22} /> {FOOD_TA[m.food.toLowerCase()]}
                </div>
              )}
              {m.note_ta && <p className="note">{m.note_ta}</p>}
            </div>
          ))}
        </section>
      )}

      {a.warning_signs?.length > 0 && (
        <section className="warn">
          <h2><Siren size={30} /> இவை இருந்தால் உடனே மருத்துவமனை வாங்க</h2>
          <ul>{a.warning_signs.map((w, i) => <li key={i}>{w.ta}</li>)}</ul>
        </section>
      )}
      <footer>இது AI உதவி குறிப்பு மட்டுமே, மருத்துவ ஆலோசனை அல்ல. மருத்துவரிடம் உறுதி செய்யுங்கள். · Assistive AI advice, not a diagnosis.</footer>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;800&display=swap');
*{box-sizing:border-box}body{margin:0;font-family:'Noto Sans Tamil',sans-serif;color:#0f172a;background:#fff}
.slip{max-width:760px;margin:0 auto;padding:28px}
header{display:flex;gap:14px;align-items:center;color:#0d9488;border-bottom:4px solid #0d9488;padding-bottom:12px}
h1{font-size:24px;margin:0}header p{margin:2px 0 0;color:#475569;font-size:14px}
.urgency{display:inline-block;margin-top:16px;padding:8px 16px;border-radius:999px;font-weight:800;font-size:20px;background:#d1fae5;color:#065f46}
.u-see_doctor_soon{background:#fef3c7;color:#92400e}.u-emergency{background:#fee2e2;color:#991b1b}.u-need_info{background:#f1f5f9;color:#334155}
.reply{font-size:20px;line-height:1.6;margin:14px 0 0}
section{margin-top:22px;border:2px solid #99f6e4;border-radius:18px;padding:16px 20px}
h2{display:flex;align-items:center;gap:10px;font-size:22px;margin:0 0 8px;color:#0f766e}
li{font-size:20px;line-height:1.6;margin:6px 0}
.med{border-top:1px dashed #cbd5e1;padding:12px 0}.med:first-of-type{border-top:0}
.medname{font-size:22px;font-weight:800}.medname span{font-weight:600;color:#475569;font-size:18px}
.slots{display:flex;gap:14px;margin-top:10px}
.slot{display:flex;flex-direction:column;align-items:center;width:110px;padding:10px;border-radius:14px;border:2px solid #0d9488;color:#0d9488}
.slot.off{border-color:#e2e8f0;color:#cbd5e1}.slot b{font-size:18px}.slot small{font-size:14px}
.sos{display:inline-block;margin-top:8px;font-size:18px;font-weight:700;color:#b45309}
.food{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:18px;font-weight:600;color:#b45309}
.note{font-size:17px;color:#334155;margin:8px 0 0}
.warn{border-color:#fca5a5;background:#fef2f2}.warn h2{color:#b91c1c}
footer{margin-top:24px;font-size:13px;color:#475569}
@media print{.slip{padding:0}section{break-inside:avoid}}
`;

export function printTamilSlip(msg) {
  const w = window.open("", "_blank", "width=820,height=1000");
  if (!w) return false;
  const body = renderToStaticMarkup(<Slip msg={msg} />);
  w.document.write(
    `<!doctype html><html lang="ta"><head><meta charset="utf-8"><title>உயிரோட்டம் குறிப்பு</title><style>${CSS}</style></head><body>${body}</body></html>`
  );
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 700);
  return true;
}

export const hasSlipContent = (msg) => {
  const a = msg.advice || {};
  return !!(a.home_care?.length || a.otc_medicines?.length || a.warning_signs?.length);
};
