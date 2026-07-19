export type AvailableTime =
  "weekday_morning" | "weekday_afternoon" | "weekend_morning" | "weekend_afternoon" | "anytime";

export const AVAILABLE_TIMES: { value: AvailableTime; label: string }[] = [
  { value: "weekday_morning", label: "วันธรรมดา เช้า" },
  { value: "weekday_afternoon", label: "วันธรรมดา บ่าย" },
  { value: "weekend_morning", label: "วันหยุด เช้า" },
  { value: "weekend_afternoon", label: "วันหยุด บ่าย" },
  { value: "anytime", label: "ไม่จำกัดเวลา" },
];

export const ALLERGY_SYMPTOMS = ["จาม", "คัน", "น้ำมูกไหล", "คัดจมูก"];

export const POLLUTION_SOURCES = [
  "ถนนใหญ่/ทางด่วน",
  "โรงงานอุตสาหกรรม",
  "พื้นที่เผาไหม้/เกษตร",
  "ก่อสร้าง",
  "ไม่มี",
];

export const PRE_CHECK_ITEMS = [
  { key: "sleep_6_8h", label: "นอนหลับ 6-8 ชั่วโมง" },
  { key: "no_caffeine_24h", label: "งดคาเฟอีน/แอลกอฮอล์ 24 ชม." },
  { key: "no_smoking_24h", label: "งดสูบบุหรี่ 24 ชม." },
  { key: "no_physio_condition", label: "ไม่มีภาวะทางสรีรวิทยา (ประจำเดือน/ไข้)" },
  { key: "no_meds", label: "ไม่ได้รับประทานยา" },
];

export const SECTION_SYMPTOMS = ["ง่วง", "ปวดหัว", "แสบตา", "แสบคอ", "ไอ", "จาม"];

export function bmiCategory(
  weightKg: number,
  heightCm: number,
): "underweight" | "normal" | "overweight" | null {
  if (!weightKg || !heightCm) return null;
  const b = weightKg / Math.pow(heightCm / 100, 2);
  if (b < 18.5) return "underweight";
  if (b < 25) return "normal";
  return "overweight";
}
