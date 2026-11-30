// Scripted demo scenarios reproducing the pitch dialogue so the on-stage demo
// is reliable even without an AI key or working live speech recognition.

let seq = 0;
export function makeMsg(partial) {
  seq += 1;
  return {
    id: `m-${Date.now()}-${seq}`,
    role: "patient", // 'patient' | 'staff'
    originalText: "",
    tamil: "",
    english: "",
    tags: [],
    alerts: [],
    lowConfidence: [],
    confidence: 0.96,
    dialect: "",
    emergency: false,
    parsedNote: "",
    ts: new Date().toISOString(),
    ...partial,
  };
}

// Dialect selector options
export const PATIENT_DIALECTS = [
  "Tamil (Regional)",
  "Tamil (Madurai / தென் தமிழ்)",
  "Tamil (Kongu / கோயம்புத்தூர்)",
  "Tamil (Tirunelveli)",
  "Tamil (Chennai / சென்னை பேச்சு)",
];

export const DOCTOR_LANGUAGES = ["English", "Hindi", "Malayalam"];

// Each scenario returns the pieces the app needs to play it.
export const SCENARIOS = {
  // 1 — Full routine consultation (the 5-step pitch flow). Populates the ticket.
  normal_consult: {
    id: "normal_consult",
    label: "Normal Consult",
    labelTa: "வழக்கமான பரிசோதனை",
    steps: [
      {
        delay: 0,
        chime: true,
        msg: {
          role: "patient",
          originalText: "வணக்கம் டாக்டர், நேத்து ராத்திரியில இருந்து வயிறு வலிக்குது, லேசா காய்ச்சல் இருக்கு.",
          tamil: "வணக்கம் டாக்டர், நேத்து ராத்திரியில இருந்து வயிறு வலிக்குது, லேசா காய்ச்சல் இருக்கு.",
          english: "Hello Doctor, I have had stomach pain since last night, with a mild fever.",
          tags: [
            { label: "Abdominal Pain", icon: "stomach" },
            { label: "Mild Fever", icon: "fever" },
          ],
          confidence: 0.96,
          dialect: "Madurai Tamil",
        },
      },
      {
        delay: 2600,
        msg: {
          role: "staff",
          originalText: "Where exactly is the pain, and did you eat outside yesterday?",
          english: "Where exactly is the pain, and did you eat outside yesterday?",
          tamil: "வலி சரியா எந்த இடத்துல இருக்கு? நேத்து வெளியில எதுவும் சாப்பிட்டீங்களா?",
          confidence: 0.99,
        },
      },
      {
        delay: 5600,
        chime: true,
        msg: {
          role: "patient",
          originalText: "வலது பக்கத்துல வலிக்குது. கல்யாண வீட்டுல சாப்பிட்டேன்.",
          tamil: "வலது பக்கத்துல வலிக்குது. கல்யாண வீட்டுல சாப்பிட்டேன்.",
          english: "Pain is on the right side. I ate at a wedding function.",
          tags: [{ label: "Right-sided pain", icon: "pain" }],
          alerts: [
            {
              text: "Right-sided abdominal pain — check appendicitis / food poisoning",
              severity: "warning",
            },
          ],
          confidence: 0.94,
          dialect: "Madurai Tamil",
        },
      },
      {
        delay: 8800,
        ticket: {
          symptoms: [
            { label_en: "Abdominal Pain", label_ta: "வயிறு வலி", icon: "stomach" },
            { label_en: "Mild Fever", label_ta: "லேசான காய்ச்சல்", icon: "fever" },
            { label_en: "Right-sided pain", label_ta: "வலது பக்க வலி", icon: "pain" },
          ],
          labs: ["CBC (Complete Blood Count)", "USG Abdomen (Ultrasound)"],
          medications: [
            {
              name: "Tab. Pantoprazole",
              dose: "40 mg",
              timing_code: "1-0-0",
              food: "Before Food",
              note_ta: "காலையில சாப்பாட்டுக்கு முன்னாடி ஒரு மாத்திரை",
            },
            {
              name: "Tab. Paracetamol",
              dose: "650 mg",
              timing_code: "SOS",
              food: "Fever > 100°F",
              note_ta: "காய்ச்சல் வந்தா மட்டும் ஒரு மாத்திரை",
            },
          ],
        },
        msg: {
          role: "staff",
          originalText:
            "Order a CBC blood test and ultrasound abdomen. Prescribe Pantoprazole 40mg before breakfast and Paracetamol 650mg if fever crosses 100.",
          english:
            "Order a CBC blood test and ultrasound abdomen. Prescribe Pantoprazole 40mg before breakfast and Paracetamol 650mg if fever crosses 100°F.",
          tamil:
            "டாக்டர் உங்களுக்கு ரத்தப் பரிசோதனையும் வயிறு ஸ்கேனும் எழுதியிருக்கார். காலையில சாப்பாட்டுக்கு முன்னாடி ஒரு மாத்திரையும், காய்ச்சல் வந்தா போட ஒரு மாத்திரையும் கொடுத்திருக்கார்.",
          confidence: 0.98,
        },
      },
    ],
  },

  // 2 — Tanglish parsing
  tanglish_input: {
    id: "tanglish_input",
    label: "Tanglish Input",
    labelTa: "தமிங்கிலம்",
    steps: [
      {
        delay: 0,
        chime: true,
        msg: {
          role: "patient",
          originalText: "Sugar tablet morning saapten, aana dizziness irukku.",
          tamil: "காலையில சர்க்கரை நோய் மாத்திரை சாப்பிட்டேன், ஆனா தலை சுத்துது.",
          english: "I took my diabetes (sugar) tablet this morning, but I feel dizzy.",
          parsedNote: "Tanglish parsed → clean English for doctor, clean Tamil for patient",
          tags: [
            { label: "Dizziness", icon: "dizziness" },
            { label: "Diabetes medication", icon: "diabetes" },
          ],
          confidence: 0.91,
          dialect: "Tanglish (Mixed)",
        },
      },
    ],
  },

  // 3 — Noisy OPD (triggers banner only)
  noisy_opd: {
    id: "noisy_opd",
    label: "Noisy OPD Warning",
    labelTa: "கூச்சல் எச்சரிக்கை",
    noise: true,
  },

  // 4 — Low-confidence dosage/duration check (opens clarify modal)
  low_confidence: {
    id: "low_confidence",
    label: "Low-Confidence Dosage Check",
    labelTa: "குறைந்த நம்பகத்தன்மை",
    steps: [
      {
        delay: 0,
        msg: {
          role: "patient",
          originalText: "காய்ச்சல் ரெண்டு நாளா இருக்கு.",
          tamil: "காய்ச்சல் ரெண்டு நாளா இருக்கு.",
          english: "I have had fever for two days.",
          tags: [{ label: "Fever", icon: "fever" }],
          confidence: 0.72,
          dialect: "Kongu Tamil",
          lowConfidence: [
            {
              word: "ரெண்டு நாளா",
              options: ["2 days (ரெண்டு நாளா)", "10 days (பத்து நாளா)"],
              question_ta:
                "நீங்க சொன்னது 'ரெண்டு நாளா' (2 days) இல்ல 'பத்து நாளா' (10 days)? மீண்டும் சொல்லவும்.",
            },
          ],
        },
      },
    ],
  },

  // 5 — Emergency triage (red)
  emergency_triage: {
    id: "emergency_triage",
    label: "Emergency Triage",
    labelTa: "அவசர சிகிச்சை",
    emergency: true,
    steps: [
      {
        delay: 0,
        chime: false,
        msg: {
          role: "patient",
          originalText: "மூச்சு வாங்குது, நெஞ்சு ரொம்ப வலிக்குது!",
          tamil: "மூச்சு வாங்குது, நெஞ்சு ரொம்ப வலிக்குது!",
          english: "I can't breathe and I have severe chest pain!",
          emergency: true,
          tags: [
            { label: "Breathlessness", icon: "breath" },
            { label: "Severe chest pain", icon: "chest" },
          ],
          alerts: [
            {
              text: "RED FLAG: Acute chest pain + dyspnea — possible cardiac event. Priority triage.",
              severity: "critical",
            },
          ],
          confidence: 0.95,
          dialect: "Chennai Tamil",
        },
      },
    ],
  },
};

export const DEMO_ORDER = [
  "normal_consult",
  "tanglish_input",
  "noisy_opd",
  "low_confidence",
  "emergency_triage",
];
