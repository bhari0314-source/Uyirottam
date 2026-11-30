import {
  Thermometer,
  HeartPulse,
  Brain,
  Wind,
  Pill,
  Droplet,
  Activity,
  Stethoscope,
  CircleDot,
  Gauge,
} from "lucide-react";

const MAP = {
  stomach: CircleDot,
  fever: Thermometer,
  dizziness: Brain,
  chest: HeartPulse,
  breath: Wind,
  headache: Brain,
  diabetes: Droplet,
  bloodpressure: Gauge,
  cough: Wind,
  pain: Activity,
  general: Stethoscope,
  pill: Pill,
};

export function symptomIcon(name) {
  return MAP[name] || Activity;
}
