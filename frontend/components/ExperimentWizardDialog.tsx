import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Heart,
  ListTodo,
  Clock,
  Check,
  ArrowLeft,
  ArrowRight,
  Activity,
  AlertCircle,
  CheckCircle2,
  Lock,
  Pencil,
  Plus,
  Info,
  Power,
} from "lucide-react";

function RadioItem({
  selected,
  onClick,
  label,
  purple = false,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  purple?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 text-xs text-foreground font-medium focus:outline-none select-none transition-colors duration-150 py-1 ${
        purple ? "hover:text-primary" : "hover:text-primary"
      }`}
    >
      <span
        className={`size-4 rounded-full border flex items-center justify-center transition-all ${
          selected
            ? purple
              ? "border-primary bg-accent/50 text-primary dark:text-primary-foreground"
              : "border-primary bg-primary/15 text-primary"
            : "border-muted-foreground/30 bg-background"
        }`}
      >
        {selected && <span className="text-[10px] font-bold">✓</span>}
      </span>
      <span>{label}</span>
    </button>
  );
}

function CheckboxItem({
  selected,
  onClick,
  label,
  purple = false,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  purple?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 text-xs text-foreground font-medium focus:outline-none select-none transition-colors duration-150 py-1 ${
        purple ? "hover:text-primary" : "hover:text-primary"
      }`}
    >
      <span
        className={`size-4 rounded-md border flex items-center justify-center transition-all ${
          selected
            ? purple
              ? "border-primary bg-accent/50 text-primary dark:text-primary-foreground"
              : "border-primary bg-primary/15 text-primary"
            : "border-muted-foreground/30 bg-background"
        }`}
      >
        {selected && <span className="text-[10px] font-bold">✓</span>}
      </span>
      <span>{label}</span>
    </button>
  );
}

interface WizardProps {
  sessionId: string;
  onClose: () => void;
}

export function ExperimentWizardDialog({ sessionId, onClose }: WizardProps) {
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);

  // Loaded database values
  const [subject, setSubject] = useState<any>(null);
  const [session, setSession] = useState<any>(null);

  // Form states
  const [vitals, setVitals] = useState({
    date: "",
    time: "",
    weight: "",
    height: "",
    systolic: "",
    diastolic: "",
    heart_rate: "",
    body_age: "",
    body_fat_pct: "",
    body_fat_kg: "",
    muscle_pct: "",
    muscle_kg: "",
    fat_free_mass_kg: "",
    bone_mass_kg: "",
    bmr: "",
    body_water_pct: "",
    protein: "",
    skeletal_muscle_kg: "",
    visceral_fat_index: "",
    body_comp_notes: "",
  });

  const [survey, setSurvey] = useState({
    hometown_address: "",
    hometown_match: "yes",
    current_address: "",
    residence_duration: "น้อยกว่า 1 ปี",
    pollution_near_hometown: "no",
    pollution_near_hometown_details: "",
    pollution_near_current: "no",
    pollution_near_current_details: "",
    window_frequency: "น้อยกว่า 1 ชั่วโมง",
    ac_frequency: "ไม่ใช้เลย",
    air_purifier_use: "ไม่เคยใช้",
    air_purifier_hours: "",
    filter_change_frequency: "ไม่เคยเปลี่ยน",
    filter_change_other: "",
    medical_diagnosis_respiratory: "no",
    medical_diagnosis_details: "",
    pollution_symptoms: "ไม่มี",
    smoking_status: "ไม่เคย",
    smoking_duration: "",
    family_smoking: "ไม่มี",
  });

  const [preCheck, setPreCheck] = useState({
    sleep_duration: "6_8h" as "less_6h" | "6_8h" | "more_8h",
    sick_today: "no" as "yes" | "no",
    period_today: "no" as "yes" | "no",
    caffeine_use: "no" as "yes" | "no",
    alcohol_use: "no" as "yes" | "no",
    smoking_use: "no" as "yes" | "no",
    meds_use: "no" as "yes" | "no",
    meds_details: "",
    other_issues: "",
    allergy_symptoms: [] as string[],
    allergy_duration: "" as "less_1h" | "more_1h" | "",
    asthma_symptoms: [] as string[],
    // Legacy fields for backward compatibility
    sleep_6_8h: true,
    caffeine_24h: false,
    smoking_24h: false,
    physio_condition: false,
    take_meds: false,
  });

  const [personalInfo, setPersonalInfo] = useState({
    first_name: "",
    last_name: "",
    gender: "male" as "male" | "female" | "other",
    age: "",
    weight_kg: "",
    height_cm: "",
    has_chronic_disease: "no" as "yes" | "no",
    chronic_disease_details: "",
  });

  const toggleAllergySymptom = (sym: string) => {
    let list = [...(preCheck.allergy_symptoms || [])];
    if (sym === "none") {
      if (list.includes("none")) {
        list = [];
      } else {
        list = ["none"];
      }
    } else {
      list = list.filter((item) => item !== "none");
      if (list.includes(sym)) {
        list = list.filter((item) => item !== sym);
      } else {
        list.push(sym);
      }
    }
    setPreCheck({
      ...preCheck,
      allergy_symptoms: list,
      allergy_duration: list.includes("none") || list.length === 0 ? "" : preCheck.allergy_duration,
    });
  };

  const toggleAsthmaSymptom = (sym: string) => {
    let list = [...(preCheck.asthma_symptoms || [])];
    if (sym === "none") {
      if (list.includes("none")) {
        list = [];
      } else {
        list = ["none"];
      }
    } else {
      list = list.filter((item) => item !== "none");
      if (list.includes(sym)) {
        list = list.filter((item) => item !== sym);
      } else {
        list.push(sym);
      }
    }
    setPreCheck({
      ...preCheck,
      asthma_symptoms: list,
    });
  };

  const [sections, setSections] = useState({
    section1: { comfort: 3, symptoms: [] as string[], other: "", startTime: "", endTime: "" },
    section2: { comfort: 3, symptoms: [] as string[], other: "", startTime: "", endTime: "" },
    section3: { comfort: 3, symptoms: [] as string[], other: "", startTime: "", endTime: "" },
    section4: { comfort: 3, symptoms: [] as string[], other: "", startTime: "", endTime: "" },
  });

  const add15Minutes = (timeStr: string): string => {
    if (!timeStr || !timeStr.includes(":")) return "";
    const [hours, minutes] = timeStr.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes)) return "";
    const totalMinutes = hours * 60 + minutes + 15;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMinutes = totalMinutes % 60;
    return `${String(newHours).padStart(2, "0")}:${String(newMinutes).padStart(2, "0")}`;
  };

  const [round, setRound] = useState(1); // Rest interval round inside step 4 (1-4)
  const [activeRoundToEdit, setActiveRoundToEdit] = useState<number | null>(null);
  const [endNotes, setEndNotes] = useState("");
  const [hasSkippedSurvey, setHasSkippedSurvey] = useState(false);
  const [sessionIndexLabel, setSessionIndexLabel] = useState("");
  const [postEval, setPostEval] = useState({
    trial_date: new Date().toISOString().split("T")[0],
    convenience: 3,
    understanding: 3,
    duration_appropriateness: 3,
    safety_feeling: 3,
    overall_satisfaction: 3,
    suggestions: "",
  });

  // Load baseline session & subject details
  useEffect(() => {
    const loadData = async () => {
      try {
        const { data: s, error: sErr } = await supabase
          .from("lab_sessions")
          .select("*, subjects(*, vitals(*))")
          .eq("id", sessionId)
          .single();

        if (sErr) throw sErr;
        setSession(s);
        setSubject(s.subjects);

        // Find latest vital record for prepopulation
        const latestVital = s.subjects?.vitals?.sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
        )[0];

        // Prepopulate Vitals
        const parsedDate = new Date(s.scheduled_at);
        setVitals({
          date: parsedDate.toISOString().slice(0, 10),
          time: parsedDate.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
          weight: s.subjects?.weight_kg ? String(s.subjects.weight_kg) : "",
          height: s.subjects?.height_cm ? String(s.subjects.height_cm) : "",
          systolic: latestVital ? String(latestVital.bp_systolic || "") : "",
          diastolic: latestVital ? String(latestVital.bp_diastolic || "") : "",
          heart_rate: latestVital ? String(latestVital.heart_rate || "") : "",
          body_age: latestVital ? String(latestVital.body_age || "") : "",
          body_fat_pct: latestVital ? String(latestVital.body_fat_pct || "") : "",
          body_fat_kg: latestVital ? String(latestVital.body_fat_kg || "") : "",
          muscle_pct: latestVital ? String(latestVital.muscle_pct || "") : "",
          muscle_kg: latestVital ? String(latestVital.muscle_kg || "") : "",
          fat_free_mass_kg: latestVital ? String(latestVital.fat_free_mass_kg || "") : "",
          bone_mass_kg: latestVital ? String(latestVital.bone_mass_kg || "") : "",
          bmr: latestVital ? String(latestVital.bmr || "") : "",
          body_water_pct: latestVital ? String(latestVital.body_water_pct || "") : "",
          protein: latestVital ? String(latestVital.protein || "") : "",
          skeletal_muscle_kg: latestVital ? String(latestVital.skeletal_muscle_kg || "") : "",
          visceral_fat_index: latestVital ? String(latestVital.visceral_fat_index || "") : "",
          body_comp_notes: latestVital ? String(latestVital.body_comp_notes || "") : "",
        });

        // Load existing survey from subject table
        const sur = s.subjects;

        if (sur && sur.current_address) {
          setHasSkippedSurvey(true);
          let notesObj: any = {};
          try {
            notesObj = JSON.parse(sur.notes || "{}");
          } catch (e) {}

          setSurvey({
            hometown_address: sur.hometown_address || "",
            hometown_match: notesObj.hometown_match || "yes",
            current_address: sur.current_address || "",
            residence_duration: sur.residence_duration || "น้อยกว่า 1 ปี",
            pollution_near_hometown: notesObj.pollution_near_hometown || "no",
            pollution_near_hometown_details: notesObj.pollution_near_hometown_details || "",
            pollution_near_current: notesObj.pollution_near_current || "no",
            pollution_near_current_details: notesObj.pollution_near_current_details || "",
            window_frequency: sur.window_frequency || "น้อยกว่า 1 ชั่วโมง",
            ac_frequency: notesObj.ac_frequency || "ไม่ใช้เลย",
            air_purifier_use: notesObj.air_purifier_use || "ไม่เคยใช้",
            air_purifier_hours: notesObj.air_purifier_hours || "",
            filter_change_frequency: notesObj.filter_change_frequency || "ไม่เคยเปลี่ยน",
            filter_change_other: notesObj.filter_change_other || "",
            medical_diagnosis_respiratory: notesObj.medical_diagnosis_respiratory || "no",
            medical_diagnosis_details: notesObj.medical_diagnosis_details || "",
            pollution_symptoms: notesObj.pollution_symptoms || "ไม่มี",
            smoking_status: notesObj.smoking_status || "ไม่เคย",
            smoking_duration: notesObj.smoking_duration || "",
            family_smoking: notesObj.family_smoking || "ไม่มี",
          });
        }

        // Prepopulate existing session rest progress
        if (s.pre_check) {
          const pc = s.pre_check as any;
          setPreCheck({
            sleep_duration: pc.sleep_duration ?? (pc.sleep_6_8h ? "6_8h" : "less_6h"),
            sick_today: pc.sick_today ?? (pc.physio_condition ? "yes" : "no"),
            period_today: pc.period_today ?? (pc.physio_condition ? "yes" : "no"),
            caffeine_use: pc.caffeine_use ?? (pc.caffeine_24h ? "yes" : "no"),
            alcohol_use: pc.alcohol_use ?? (pc.caffeine_24h ? "yes" : "no"),
            smoking_use: pc.smoking_use ?? (pc.smoking_24h ? "yes" : "no"),
            meds_use: pc.meds_use ?? (pc.take_meds ? "yes" : "no"),
            meds_details: pc.meds_details ?? "",
            other_issues: pc.other_issues ?? "",
            allergy_symptoms: pc.allergy_symptoms ?? [],
            allergy_duration: pc.allergy_duration ?? "",
            asthma_symptoms: pc.asthma_symptoms ?? [],
            // Legacy fallbacks
            sleep_6_8h: pc.sleep_6_8h ?? true,
            caffeine_24h: pc.caffeine_24h ?? false,
            smoking_24h: pc.smoking_24h ?? false,
            physio_condition: pc.physio_condition ?? false,
            take_meds: pc.take_meds ?? false,
          });
        }

        // Prepopulate personalInfo
        if (s.subjects) {
          const sub = s.subjects;
          let subNotes: any = {};
          try {
            subNotes = JSON.parse(sub.notes || "{}");
          } catch (e) {}

          setPersonalInfo({
            first_name: sub.first_name || "",
            last_name: sub.last_name || "",
            gender: sub.gender || "male",
            age: sub.age ? String(sub.age) : "",
            weight_kg: latestVital?.weight_kg
              ? String(latestVital.weight_kg)
              : sub.weight_kg
                ? String(sub.weight_kg)
                : "",
            height_cm: latestVital?.height_cm
              ? String(latestVital.height_cm)
              : sub.height_cm
                ? String(sub.height_cm)
                : "",
            has_chronic_disease:
              subNotes.has_chronic_disease || subNotes.medical_diagnosis_respiratory || "no",
            chronic_disease_details:
              subNotes.chronic_disease_details || subNotes.medical_diagnosis_details || "",
          });
        }

        const s1 = s.section1 as any;
        const s2 = s.section2 as any;
        const s3 = s.section3 as any;
        const s4 = s.section4 as any;

        setSections({
          section1: {
            comfort: s1?.comfort_rating ?? 3,
            symptoms: s1?.symptoms ?? [],
            other: s1?.other_symptoms ?? "",
            startTime: s1?.start_time ?? "",
            endTime: s1?.end_time ?? "",
          },
          section2: {
            comfort: s2?.comfort_rating ?? 3,
            symptoms: s2?.symptoms ?? [],
            other: s2?.other_symptoms ?? "",
            startTime: s2?.start_time ?? "",
            endTime: s2?.end_time ?? "",
          },
          section3: {
            comfort: s3?.comfort_rating ?? 3,
            symptoms: s3?.symptoms ?? [],
            other: s3?.other_symptoms ?? "",
            startTime: s3?.start_time ?? "",
            endTime: s3?.end_time ?? "",
          },
          section4: {
            comfort: s4?.comfort_rating ?? 3,
            symptoms: s4?.symptoms ?? [],
            other: s4?.other_symptoms ?? "",
            startTime: s4?.start_time ?? "",
            endTime: s4?.end_time ?? "",
          },
        });

        setEndNotes(s.notes || "");

        const schedDate = s.scheduled_at
          ? new Date(s.scheduled_at).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0];

        if (s.post_eval) {
          const pe = typeof s.post_eval === "string" ? JSON.parse(s.post_eval) : s.post_eval;
          setPostEval({
            trial_date: pe.trial_date || schedDate,
            convenience: pe.convenience ?? 3,
            understanding: pe.understanding ?? 3,
            duration_appropriateness: pe.duration_appropriateness ?? 3,
            safety_feeling: pe.safety_feeling ?? 3,
            overall_satisfaction: pe.overall_satisfaction ?? 3,
            suggestions: pe.suggestions || "",
          });
        } else {
          setPostEval((prev) => ({
            ...prev,
            trial_date: schedDate,
          }));
        }

        // Fetch all sessions of the subject inside the wizard to label it
        const { data: allSess } = await supabase
          .from("lab_sessions")
          .select("id, scheduled_at")
          .eq("subject_id", s.subject_id)
          .order("scheduled_at", { ascending: true });

        if (allSess && allSess.length > 1) {
          const idx = allSess.findIndex((x) => x.id === sessionId);
          setSessionIndexLabel(` (ครั้งที่ ${idx + 1})`);
        } else {
          setSessionIndexLabel("");
        }

        // Auto-progression if session is already in_progress
        if (s.status === "in_progress") {
          setStep(4);
          setActiveRoundToEdit(null);
        } else {
          setStep(1);
        }
      } catch (e: any) {
        toast.error("ล้มเหลวในการดึงข้อมูลการทดลอง: " + e.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [sessionId]);

  const handleSaveStep1 = async () => {
    try {
      if (!vitals.systolic || !vitals.diastolic || !vitals.heart_rate) {
        toast.warning("โปรดกรอกข้อมูลความดันโลหิตตัวบน/ตัวล่าง และชีพจรให้ครบถ้วน");
        return;
      }

      const weightNum = vitals.weight ? Number(vitals.weight) : null;
      const heightNum = vitals.height ? Number(vitals.height) : null;
      const systolicNum = Number(vitals.systolic);
      const diastolicNum = Number(vitals.diastolic);
      const heartRateNum = Number(vitals.heart_rate);

      if (
        isNaN(systolicNum) ||
        isNaN(diastolicNum) ||
        isNaN(heartRateNum) ||
        (weightNum !== null && isNaN(weightNum)) ||
        (heightNum !== null && isNaN(heightNum))
      ) {
        toast.warning("โปรดกรอกข้อมูลสัญญาณชีพเป็นตัวเลขเท่านั้น");
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;

      // Check if a vital record for this session_id already exists in the vitals table
      const { data: existingVital } = await supabase
        .from("vitals")
        .select("id")
        .eq("session_id", session.id)
        .maybeSingle();

      const vitalsPayload = {
        subject_id: session.subject_id,
        session_id: session.id,
        weight_kg: weightNum,
        height_cm: heightNum,
        bp_systolic: systolicNum,
        bp_diastolic: diastolicNum,
        heart_rate: heartRateNum,
        body_age: vitals.body_age ? Number(vitals.body_age) : null,
        body_fat_pct: vitals.body_fat_pct ? Number(vitals.body_fat_pct) : null,
        body_fat_kg: vitals.body_fat_kg ? Number(vitals.body_fat_kg) : null,
        muscle_pct: vitals.muscle_pct ? Number(vitals.muscle_pct) : null,
        muscle_kg: vitals.muscle_kg ? Number(vitals.muscle_kg) : null,
        fat_free_mass_kg: vitals.fat_free_mass_kg ? Number(vitals.fat_free_mass_kg) : null,
        bone_mass_kg: vitals.bone_mass_kg ? Number(vitals.bone_mass_kg) : null,
        bmr: vitals.bmr ? Number(vitals.bmr) : null,
        body_water_pct: vitals.body_water_pct ? Number(vitals.body_water_pct) : null,
        protein: vitals.protein ? Number(vitals.protein) : null,
        skeletal_muscle_kg: vitals.skeletal_muscle_kg ? Number(vitals.skeletal_muscle_kg) : null,
        visceral_fat_index: vitals.visceral_fat_index ? Number(vitals.visceral_fat_index) : null,
        body_comp_notes: vitals.body_comp_notes || null,
        recorded_by: user?.id || null,
        recorded_at: new Date().toISOString(),
      };

      let vError;
      if (existingVital) {
        // UPDATE existing record
        const { error } = await supabase
          .from("vitals")
          .update(vitalsPayload as any)
          .eq("id", existingVital.id);
        vError = error;
      } else {
        // INSERT new record
        const { error } = await supabase.from("vitals").insert(vitalsPayload as any);
        vError = error;
      }

      if (vError) throw new Error("ล้มเหลวในการบันทึกสัญญาณชีพ: " + vError.message);

      const { error: subError } = await supabase
        .from("subjects")
        .update({
          weight_kg: weightNum,
          height_cm: heightNum,
        } as any)
        .eq("id", session.subject_id);
      if (subError) throw new Error("ล้มเหลวในการอัปเดตข้อมูลอาสาสมัคร: " + subError.message);

      toast.success("บันทึกข้อมูลสัญญาณชีพเรียบร้อย");

      const { data: currentSubject } = await supabase
        .from("subjects")
        .select("current_address")
        .eq("id", session.subject_id)
        .single();

      setHasSkippedSurvey(false);
      setStep(2);
    } catch (e: any) {
      toast.error("เกิดข้อผิดพลาด: " + e.message);
    }
  };

  const handleSaveStep2 = async () => {
    try {
      if (!survey.current_address || !survey.hometown_address) {
        toast.warning("โปรดระบุที่อยู่และภูมิลำเนาให้ครบถ้วน");
        return;
      }

      const surveyPayload = {
        current_address: survey.current_address,
        hometown_address: survey.hometown_address,
        residence_duration: survey.residence_duration,
        window_frequency: survey.window_frequency,
        notes: JSON.stringify({
          hometown_match: survey.hometown_match,
          ac_frequency: survey.ac_frequency,
          air_purifier_use: survey.air_purifier_use,
          air_purifier_hours: survey.air_purifier_hours,
          filter_change_frequency: survey.filter_change_frequency,
          filter_change_other: survey.filter_change_other,
          medical_diagnosis_respiratory: survey.medical_diagnosis_respiratory,
          medical_diagnosis_details: survey.medical_diagnosis_details,
          pollution_symptoms: survey.pollution_symptoms,
          smoking_status: survey.smoking_status,
          smoking_duration: survey.smoking_duration,
          family_smoking: survey.family_smoking,
        }),
      };

      const { error } = await supabase
        .from("subjects")
        .update(surveyPayload as any)
        .eq("id", session.subject_id);

      if (error) throw error;

      toast.success("บันทึกแบบสำรวจสุขภาพและสิ่งแวดล้อมเสร็จสิ้น");
      qc.invalidateQueries({ queryKey: ["sessions"] });
      setStep(3);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // STEP 3 Save handler (Pre-check screening standalone page)
  const handleSavePreCheck = async () => {
    try {
      if (
        !personalInfo.first_name ||
        !personalInfo.last_name ||
        !personalInfo.gender ||
        !personalInfo.age ||
        !personalInfo.weight_kg ||
        !personalInfo.height_cm
      ) {
        toast.warning("โปรดกรอกข้อมูลส่วนบุคคลในส่วนที่ 1 ให้ครบถ้วน");
        return;
      }

      // 1. Allergy screening validation
      if (!preCheck.allergy_symptoms || preCheck.allergy_symptoms.length === 0) {
        toast.warning("โปรดเลือกอาการในแบบคัดกรองอาการภูมิแพ้ ข้อ 1");
        return;
      }
      const hasAllergySymptoms = preCheck.allergy_symptoms.length > 0;
      const hasSelectedNoneAllergy = preCheck.allergy_symptoms.includes("none");
      if (hasAllergySymptoms && !hasSelectedNoneAllergy && !preCheck.allergy_duration) {
        toast.warning("โปรดระบุระยะเวลาเฉลี่ยของอาการภูมิแพ้ในแบบคัดกรองอาการภูมิแพ้ ข้อ 2");
        return;
      }

      // 2. Asthma screening validation
      if (!preCheck.asthma_symptoms || preCheck.asthma_symptoms.length === 0) {
        toast.warning("โปรดเลือกอาการในแบบคัดกรองอาการหอบหืด ข้อ 1");
        return;
      }

      // 3. Update subjects table with Part 1 data
      let subNotes = {};
      try {
        subNotes = subject?.notes ? JSON.parse(subject.notes) : {};
      } catch (e) {}
      const updatedNotes = {
        ...subNotes,
        has_chronic_disease: personalInfo.has_chronic_disease,
        chronic_disease_details: personalInfo.chronic_disease_details,
      };

      const { error: subjectError } = await supabase
        .from("subjects")
        .update({
          first_name: personalInfo.first_name,
          last_name: personalInfo.last_name,
          gender: personalInfo.gender,
          age: personalInfo.age ? Number(personalInfo.age) : null,
          weight_kg: personalInfo.weight_kg ? Number(personalInfo.weight_kg) : null,
          height_cm: personalInfo.height_cm ? Number(personalInfo.height_cm) : null,
          notes: JSON.stringify(updatedNotes),
        } as any)
        .eq("id", session.subject_id);

      if (subjectError) throw subjectError;

      // 2. Update vitals record if it exists
      const { data: existingVital } = await supabase
        .from("vitals")
        .select("id")
        .eq("session_id", session.id)
        .maybeSingle();

      if (existingVital) {
        await supabase
          .from("vitals")
          .update({
            weight_kg: personalInfo.weight_kg ? Number(personalInfo.weight_kg) : null,
            height_cm: personalInfo.height_cm ? Number(personalInfo.height_cm) : null,
          })
          .eq("id", existingVital.id);
      }

      // 3. Update lab_sessions pre_check
      const { error } = await supabase
        .from("lab_sessions")
        .update({
          pre_check: preCheck,
          status: "in_progress",
        } as any)
        .eq("id", session.id);

      if (error) throw error;

      toast.success("บันทึกประเมินคัดกรองก่อนเริ่มทำกิจกรรมเสร็จสิ้น เริ่มการทดลอง");

      const { data: updatedSession } = await supabase
        .from("lab_sessions")
        .select("*, subjects(*, vitals(*))")
        .eq("id", session.id)
        .single();
      if (updatedSession) {
        setSession(updatedSession);
        setSubject(updatedSession.subjects);
      }

      qc.invalidateQueries({ queryKey: ["sessions"] });
      setStep(4);
      setActiveRoundToEdit(null); // Show overview
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSaveStep4Round = async () => {
    try {
      const activeRound = activeRoundToEdit || round;
      const roundKey = `section${activeRound}` as "section1" | "section2" | "section3" | "section4";
      const currentRoundData = sections[roundKey];

      if (!currentRoundData.startTime) {
        toast.warning("โปรดกรอกเวลาเริ่มต้นเก็บบันทึกข้อมูล");
        return;
      }

      const updatePayload: any = {};

      updatePayload[roundKey] = {
        time: new Date().toISOString(),
        comfort_rating: currentRoundData.comfort,
        symptoms: currentRoundData.symptoms,
        other_symptoms: currentRoundData.other,
        start_time: currentRoundData.startTime,
        end_time: currentRoundData.endTime,
      };

      const { error } = await supabase
        .from("lab_sessions")
        .update(updatePayload)
        .eq("id", session.id);

      if (error) throw error;

      toast.success(`บันทึกผลการประเมินพักรอบที่ ${activeRound} สำเร็จ`);

      const { data: updatedSession } = await supabase
        .from("lab_sessions")
        .select("*, subjects(*, vitals(*))")
        .eq("id", session.id)
        .single();
      if (updatedSession) {
        setSession(updatedSession);
        setSubject(updatedSession.subjects);
      }

      setActiveRoundToEdit(null);
      qc.invalidateQueries({ queryKey: ["sessions"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const isRoundSaved = (rNum: number) => {
    const data = (session as any)[`section${rNum}`];
    return !!(data && data.comfort_rating !== undefined);
  };

  const handleConclude = async () => {
    try {
      // Validate date
      if (!postEval.trial_date) {
        toast.warning("โปรดระบุวันที่เข้าร่วมการทดลอง");
        return;
      }

      // End session
      const { error: sError } = await supabase
        .from("lab_sessions")
        .update({
          status: "completed",
          notes: endNotes,
          post_eval: postEval,
        } as any)
        .eq("id", session.id);
      if (sError) throw sError;

      // Update subject status to completed
      const { error: subError } = await supabase
        .from("subjects")
        .update({ status: "completed" as any })
        .eq("id", session.subject_id);
      if (subError) throw subError;

      toast.success("สิ้นสุดและบันทึกประวัติเซสชันการทดลองเสร็จสมบูรณ์");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleSymptom = (
    roundKey: "section1" | "section2" | "section3" | "section4",
    symptom: string,
  ) => {
    const current = sections[roundKey];
    let nextSymptoms = [...current.symptoms];

    if (symptom === "ไม่มีอาการใด ๆ") {
      if (nextSymptoms.includes("ไม่มีอาการใด ๆ")) {
        nextSymptoms = [];
      } else {
        nextSymptoms = ["ไม่มีอาการใด ๆ"];
      }
    } else {
      nextSymptoms = nextSymptoms.filter((s) => s !== "ไม่มีอาการใด ๆ");
      if (nextSymptoms.includes(symptom)) {
        nextSymptoms = nextSymptoms.filter((s) => s !== symptom);
      } else {
        nextSymptoms.push(symptom);
      }
    }

    setSections({
      ...sections,
      [roundKey]: {
        ...current,
        symptoms: nextSymptoms,
      },
    });
  };

  if (loading || !subject || !session) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-md text-center py-12">
          <Clock className="size-8 text-muted-foreground animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">กำลังโหลดข้อมูลเซสชันการทดลอง…</p>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[95vh] md:h-[90vh] flex flex-col p-6 gap-4 overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <DialogTitle className="text-lg font-semibold flex items-center gap-2">
                <Activity className="size-5 text-primary" />
                ดำเนินเซสชันการทดลอง: {subject.first_name} {subject.last_name}
                {sessionIndexLabel}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                รหัสอาสาสมัคร: {subject.subject_code || "รอสร้างรหัส"} | อายุ: {subject.age} ปี |
                เพศ:{" "}
                {subject.gender === "male" ? "ชาย" : subject.gender === "female" ? "หญิง" : "อื่นๆ"}
              </DialogDescription>
            </div>
            <div className="flex gap-2 mr-6">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStep(n)}
                  title={`ไปยังขั้นตอนที่ ${n}`}
                  className={`size-7 rounded-full text-xs font-bold grid place-items-center border transition-all cursor-pointer hover:scale-110 active:scale-95 ${
                    step === n
                      ? "bg-primary text-primary-foreground border-primary shadow-xs ring-2 ring-primary/20"
                      : step > n
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500 hover:bg-emerald-500/20"
                        : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {step > n ? <Check className="size-3.5" /> : n}
                </button>
              ))}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 py-1 min-h-0">
          {/* STEP 1: Baseline & Vitals */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                {/* Left Column: Baseline Details */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Heart className="size-4 text-rose-500" />
                    ตรวจวัดร่างกายพื้นฐานก่อนการทดลอง
                  </h3>
                  <div className="space-y-3 bg-muted/40 p-4 rounded-2xl border border-border/50">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">วันที่ทดลอง</Label>
                      <Input
                        type="date"
                        value={vitals.date}
                        onChange={(e) => setVitals({ ...vitals, date: e.target.value })}
                        disabled
                        className="bg-background/80"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">เวลาเริ่ม</Label>
                      <Input
                        type="time"
                        value={vitals.time}
                        onChange={(e) => setVitals({ ...vitals, time: e.target.value })}
                        disabled
                        className="bg-background/80"
                      />
                    </div>
                  </div>
                  <div className="bg-sky-500/5 border border-sky-500/10 rounded-xl p-3 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-bold text-sky-700 dark:text-sky-400 block mb-0.5">
                      💡 คำแนะนำ:
                    </span>
                    กรอกค่าความดันตัวบน (SYS), ความดันตัวล่าง (DIA) และอัตราการเต้นของหัวใจ (ชีพจร)
                    บนตัวเครื่องวัดความดันจำลองทางด้านขวา หรือกดปุ่ม Power
                    สีม่วงบนเครื่องเพื่อบันทึกไปขั้นตอนถัดไป
                  </div>
                </div>

                {/* Right Column: Visual BPM Monitor */}
                <div className="flex justify-center py-2">
                  <div className="bg-slate-50 dark:bg-slate-900 border-2 border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-lg w-64 flex flex-col items-center gap-4 relative animate-in zoom-in-95 duration-300">
                    {/* Device Logo */}
                    <div className="text-slate-400 dark:text-slate-500 font-bold tracking-widest text-[9px] uppercase leading-none">
                      smart BPM
                    </div>

                    {/* LCD Screen */}
                    <div className="bg-accent/45 dark:bg-purple-950/20 border-2 border-primary/20 dark:border-purple-900/30 rounded-2xl p-4 w-full aspect-[4/5] flex flex-col justify-between shadow-inner relative overflow-hidden">
                      {/* LCD Reflection Gloss */}
                      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />

                      {/* Screen Time Indicator */}
                      <div className="text-center font-mono text-[9px] text-primary/80 dark:text-purple-400/80 font-bold tracking-wider">
                        {vitals.time || "10:37"} AM
                      </div>

                      {/* SYS / DIA / PULSE Inputs */}
                      <div className="space-y-3.5 my-auto pt-2">
                        {/* SYS */}
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col text-[10px] text-primary dark:text-purple-300 font-bold leading-none">
                            <span>SYS</span>
                            <span className="text-[8px] text-primary/70 dark:text-purple-400/70 font-medium">
                              mmHg
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="---"
                            value={vitals.systolic}
                            onChange={(e) => setVitals({ ...vitals, systolic: e.target.value })}
                            className="w-24 text-right bg-transparent border-b-2 border-primary/20 dark:border-purple-800/40 text-foreground dark:text-purple-50 font-mono text-3xl font-bold focus:outline-none focus:border-primary pr-1 h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        </div>

                        {/* DIA */}
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col text-[10px] text-primary dark:text-purple-300 font-bold leading-none">
                            <span>DIA</span>
                            <span className="text-[8px] text-primary/70 dark:text-purple-400/70 font-medium">
                              mmHg
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="---"
                            value={vitals.diastolic}
                            onChange={(e) => setVitals({ ...vitals, diastolic: e.target.value })}
                            className="w-24 text-right bg-transparent border-b-2 border-primary/20 dark:border-purple-800/40 text-foreground dark:text-purple-50 font-mono text-3xl font-bold focus:outline-none focus:border-primary pr-1 h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        </div>

                        {/* PULSE */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-[10px] text-primary dark:text-purple-300 font-bold leading-none">
                            <Heart className="size-3 text-rose-500 fill-rose-500 animate-pulse" />
                            <div className="flex flex-col">
                              <span>PUL</span>
                              <span className="text-[8px] text-primary/70 dark:text-purple-400/70 font-medium">
                                /min
                              </span>
                            </div>
                          </div>
                          <input
                            type="number"
                            placeholder="---"
                            value={vitals.heart_rate}
                            onChange={(e) => setVitals({ ...vitals, heart_rate: e.target.value })}
                            className="w-24 text-right bg-transparent border-b-2 border-primary/20 dark:border-purple-800/40 text-foreground dark:text-purple-50 font-mono text-3xl font-bold focus:outline-none focus:border-primary pr-1 h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Hardware Buttons */}
                    <div className="grid grid-cols-4 gap-2 w-full pt-1">
                      <div className="col-span-3 grid grid-cols-3 gap-1.5">
                        <div className="h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 select-none shadow-xs border border-slate-300/10">
                          －
                        </div>
                        <div className="h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-500 dark:text-slate-400 select-none shadow-xs border border-slate-300/10">
                          SET
                        </div>
                        <div className="h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 select-none shadow-xs border border-slate-300/10">
                          ＋
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveStep1}
                        className="h-8 rounded-full bg-primary hover:bg-primary/95 active:scale-95 flex items-center justify-center text-white shadow-xs cursor-pointer select-none transition-colors border border-primary/20"
                        title="กดปุ่มเพื่อบันทึกและไปขั้นตอนถัดไป"
                      >
                        <Power className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t">
                <Button
                  onClick={handleSaveStep1}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1"
                >
                  บันทึกสัญญาณชีพ &amp; ถัดไป <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Health & Environmental Survey */}
          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <ListTodo className="size-4 text-primary" />
                ฟอร์มที่ 1 แบบสำรวจข้อมูลสุขภาพและสิ่งแวดล้อม
              </h3>
              <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg leading-relaxed">
                แบบสำรวจนี้จัดทำขึ้นเพื่อเก็บข้อมูลเกี่ยวกับสภาพแวดล้อมที่พักอาศัยและสุขภาพของผู้เข้าร่วมโครงการวิจัย
                โดยมุ่งเน้นศึกษาความสัมพันธ์ระหว่างการสัมผัสมลพิษทางอากาศ (เช่น ฝุ่นควัน PM2.5)
                กับอาการทางสุขภาพของผู้เข้าร่วมโครงการวิจัย ในพื้นที่อำเภอท่าศาลา
                จังหวัดนครศรีธรรมราช ข้อมูลทั้งหมดจะถูกเก็บรักษาเป็นความลับ
              </p>

              <div className="space-y-4 pt-2">
                <div className="bg-muted/10 p-4 rounded-lg border border-border/40 space-y-3">
                  <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
                    ส่วนที่ 1: ที่อยู่และภูมิลำเนา
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>1. ภูมิลำเนาของท่าน (จังหวัด, อำเภอ, ตำบล) *</Label>
                      <Input
                        placeholder="ระบุภูมิลำเนาเกิด"
                        value={survey.hometown_address}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSurvey({
                            ...survey,
                            hometown_address: val,
                            current_address:
                              survey.hometown_match === "yes" ? val : survey.current_address,
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>2. ที่อยู่ปัจจุบันตรงกับภูมิลำเนาหรือไม่? *</Label>
                      <Select
                        value={survey.hometown_match}
                        onValueChange={(v) => {
                          setSurvey({
                            ...survey,
                            hometown_match: v,
                            current_address:
                              v === "yes" ? survey.hometown_address : survey.current_address,
                          });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">ใช่</SelectItem>
                          <SelectItem value="no">ไม่ใช่ (ระบุในช่องถัดไป)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {survey.hometown_match === "no" && (
                    <div className="space-y-1.5">
                      <Label>โปรดระบุที่อยู่ปัจจุบันของท่าน *</Label>
                      <Input
                        placeholder="ระบุหอพัก/บ้านเช่า หรือที่อยู่อาศัยปัจจุบัน"
                        value={survey.current_address}
                        onChange={(e) => setSurvey({ ...survey, current_address: e.target.value })}
                      />
                    </div>
                  )}
                  {survey.hometown_match === "yes" && (
                    <div className="space-y-1.5">
                      <Label>ยืนยันที่อยู่ปัจจุบัน (ดึงข้อมูลตามภูมิลำเนา) *</Label>
                      <Input
                        placeholder="ระบุที่อยู่ปัจจุบัน"
                        value={survey.current_address}
                        onChange={(e) => setSurvey({ ...survey, current_address: e.target.value })}
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>3. ระยะเวลาการอาศัย ณ ที่อยู่ปัจจุบัน *</Label>
                    <Select
                      value={survey.residence_duration}
                      onValueChange={(v) => setSurvey({ ...survey, residence_duration: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="น้อยกว่า 1 ปี">น้อยกว่า 1 ปี</SelectItem>
                        <SelectItem value="1-2 ปี">1-2 ปี</SelectItem>
                        <SelectItem value="3-4 ปี">3-4 ปี</SelectItem>
                        <SelectItem value="มากกว่า 4 ปี">มากกว่า 4 ปี</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="bg-muted/10 p-4 rounded-lg border border-border/40 space-y-3">
                  <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
                    ส่วนที่ 2: แหล่งกำเนิดมลพิษ
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>
                        4.1 บ้านเกิด/ภูมิลำเนาตั้งอยู่ใกล้แหล่งกำเนิดมลพิษอื่นหรือไม่? *
                      </Label>
                      <Select
                        value={survey.pollution_near_hometown}
                        onValueChange={(v) => setSurvey({ ...survey, pollution_near_hometown: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">ใช่ (โปรดระบุด้านล่าง)</SelectItem>
                          <SelectItem value="no">ไม่ใช่</SelectItem>
                        </SelectContent>
                      </Select>
                      {survey.pollution_near_hometown === "yes" && (
                        <Input
                          className="mt-2 text-xs"
                          placeholder="ระบุ เช่น โรงงาน, สถานที่ก่อสร้าง, พื้นที่เผาขยะ"
                          value={survey.pollution_near_hometown_details}
                          onChange={(e) =>
                            setSurvey({
                              ...survey,
                              pollution_near_hometown_details: e.target.value,
                            })
                          }
                        />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>4.2 ที่อยู่ปัจจุบันตั้งอยู่ใกล้แหล่งกำเนิดมลพิษอื่นหรือไม่? *</Label>
                      <Select
                        value={survey.pollution_near_current}
                        onValueChange={(v) => setSurvey({ ...survey, pollution_near_current: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">ใช่ (โปรดระบุด้านล่าง)</SelectItem>
                          <SelectItem value="no">ไม่ใช่</SelectItem>
                        </SelectContent>
                      </Select>
                      {survey.pollution_near_current === "yes" && (
                        <Input
                          className="mt-2 text-xs"
                          placeholder="ระบุ เช่น โรงแรม/ก่อสร้าง, เผาขยะหอพัก"
                          value={survey.pollution_near_current_details}
                          onChange={(e) =>
                            setSurvey({ ...survey, pollution_near_current_details: e.target.value })
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-muted/10 p-4 rounded-lg border border-border/40 space-y-3">
                  <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
                    ส่วนที่ 3: พฤติกรรมในที่อยู่อาศัยปัจจุบัน
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>5. เปิดหน้าต่างระบายอากาศ เฉลี่ยวันละกี่ชั่วโมง? *</Label>
                      <Select
                        value={survey.window_frequency}
                        onValueChange={(v) => setSurvey({ ...survey, window_frequency: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="น้อยกว่า 1 ชั่วโมง">น้อยกว่า 1 ชั่วโมง</SelectItem>
                          <SelectItem value="1-4 ชั่วโมง">1-4 ชั่วโมง</SelectItem>
                          <SelectItem value="4-8 ชั่วโมง">4-8 ชั่วโมง</SelectItem>
                          <SelectItem value="มากกว่า 8 ชั่วโมง">มากกว่า 8 ชั่วโมง</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>6. ความถี่ในการใช้เครื่องปรับอากาศ (แอร์)? *</Label>
                      <Select
                        value={survey.ac_frequency}
                        onValueChange={(v) => setSurvey({ ...survey, ac_frequency: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ไม่ใช้เลย">ไม่ใช้เลย</SelectItem>
                          <SelectItem value="ใช้บ้าง">ใช้บ้าง (เฉพาะวันที่ร้อนจัด)</SelectItem>
                          <SelectItem value="ใช้เป็นประจำ">ใช้เป็นประจำ (เปิดนอนทุกคืน)</SelectItem>
                          <SelectItem value="ใช้ตลอดเวลา">
                            ใช้ตลอดเวลา (เปิดเกือบ 24 ชั่วโมง)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label>7. ใช้เครื่องฟอกอากาศที่บ้านหรือไม่? *</Label>
                      <Select
                        value={survey.air_purifier_use}
                        onValueChange={(v) => setSurvey({ ...survey, air_purifier_use: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ไม่เคยใช้">ไม่เคยใช้</SelectItem>
                          <SelectItem value="เคยใช้ แต่ไม่บ่อย">เคยใช้ แต่ไม่บ่อย</SelectItem>
                          <SelectItem value="ใช้เป็นประจำ">ใช้เป็นประจำ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {survey.air_purifier_use !== "ไม่เคยใช้" && (
                      <>
                        <div className="space-y-1.5">
                          <Label>เปิดเครื่องฟอกเฉลี่ย (ชั่วโมง/วัน)</Label>
                          <Input
                            type="number"
                            placeholder="ชั่วโมง"
                            value={survey.air_purifier_hours}
                            onChange={(e) =>
                              setSurvey({ ...survey, air_purifier_hours: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>เปลี่ยนไส้กรองเครื่องฟอกบ่อยแค่ไหน? *</Label>
                          <Select
                            value={survey.filter_change_frequency}
                            onValueChange={(v) =>
                              setSurvey({ ...survey, filter_change_frequency: v })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ทุก 3 เดือน">ทุก 3 เดือน</SelectItem>
                              <SelectItem value="ทุก 6 เดือน">ทุก 6 เดือน</SelectItem>
                              <SelectItem value="ทุก 1 ปี">ทุก 1 ปี</SelectItem>
                              <SelectItem value="ไม่เคยเปลี่ยน">ไม่เคยเปลี่ยน</SelectItem>
                              <SelectItem value="อื่นๆ">อื่นๆ</SelectItem>
                            </SelectContent>
                          </Select>
                          {survey.filter_change_frequency === "อื่นๆ" && (
                            <Input
                              className="mt-1.5 text-xs"
                              placeholder="ระบุเพิ่มเติม"
                              value={survey.filter_change_other}
                              onChange={(e) =>
                                setSurvey({ ...survey, filter_change_other: e.target.value })
                              }
                            />
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-muted/10 p-4 rounded-lg border border-border/40 space-y-3">
                  <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
                    ส่วนที่ 4: ประวัติสุขภาพและการวินิจฉัย
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>
                        8.
                        ท่านเคยได้รับการวินิจฉัยจากแพทย์ว่ามีโรคเกี่ยวกับระบบทางเดินหายใจหรือหัวใจและหลอดเลือดหรือไม่
                        ? (เช่น ภูมิแพ้ หอบหืด) *
                      </Label>
                      <Select
                        value={survey.medical_diagnosis_respiratory}
                        onValueChange={(v) =>
                          setSurvey({ ...survey, medical_diagnosis_respiratory: v })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">ใช่ (ได้รับการวินิจฉัยจากแพทย์)</SelectItem>
                          <SelectItem value="no">ไม่ใช่</SelectItem>
                        </SelectContent>
                      </Select>
                      {survey.medical_diagnosis_respiratory === "yes" && (
                        <div className="space-y-1.5 mt-2">
                          <Label className="text-[10px] text-muted-foreground leading-normal">
                            โปรดระบุ
                            การวินิจฉัยจากแพทย์ว่ามีโรคเกี่ยวกับระบบทางเดินหายใจหรือหัวใจและหลอดเลือด
                            เช่น ภูมิแพ้ หอบหืด
                          </Label>
                          <Input
                            className="text-xs"
                            placeholder="ระบุรายละเอียดการวินิจฉัย"
                            value={survey.medical_diagnosis_details}
                            onChange={(e) =>
                              setSurvey({ ...survey, medical_diagnosis_details: e.target.value })
                            }
                          />
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>9. เคยมีอาการทางสุขภาพจากมลพิษฝุ่นควันหรือไม่? *</Label>
                      <Select
                        value={survey.pollution_symptoms}
                        onValueChange={(v) => setSurvey({ ...survey, pollution_symptoms: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="มี">มี (เช่น แสบจมูก, ไอ, คัดจมูก)</SelectItem>
                          <SelectItem value="ไม่มี">ไม่มี</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label>10. ท่านเคยสูบบุหรี่หรือไม่? *</Label>
                      <Select
                        value={survey.smoking_status}
                        onValueChange={(v) => setSurvey({ ...survey, smoking_status: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="เคย">เคยสูบ</SelectItem>
                          <SelectItem value="ไม่เคย">ไม่เคยสูบ</SelectItem>
                        </SelectContent>
                      </Select>
                      {survey.smoking_status === "เคย" && (
                        <Input
                          className="mt-2 text-xs"
                          placeholder="ระบุระยะเวลาที่สูบ (เช่น 2 ปี)"
                          value={survey.smoking_duration}
                          onChange={(e) =>
                            setSurvey({ ...survey, smoking_duration: e.target.value })
                          }
                        />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>11. มีสมาชิกสูบบุหรี่ภายในตัวบ้านพักหรือไม่? *</Label>
                      <Select
                        value={survey.family_smoking}
                        onValueChange={(v) => setSurvey({ ...survey, family_smoking: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="มี">มีสมาชิกสูบ</SelectItem>
                          <SelectItem value="ไม่มี">ไม่มีสมาชิกสูบ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="size-4 mr-1" /> ย้อนกลับ
                </Button>
                <Button onClick={handleSaveStep2}>
                  บันทึก &amp; ถัดไป <ArrowRight className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: แบบสอบถามการศึกษาผลกระทบของสิ่งเร้าทางสิ่งแวดล้อมต่อการตอบสนองทางสรีรวิทยาของมนุษย์ (ประเมินการเริ่มการเก็บข้อมูล) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-sky-500/5 border border-sky-500/20 rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-bold text-sky-600 flex items-start gap-1.5 border-b pb-2 leading-relaxed">
                  <AlertCircle className="size-4 mt-0.5 shrink-0" />
                  <span>
                    แบบสอบถามการศึกษาผลกระทบของสิ่งเร้าทางสิ่งเเวดล้อมต่อการตอบสนองทางสรีรวิทยาของมนุษย์
                    (ประเมินการเริ่มการเก็บข้อมูล)
                  </span>
                </h3>

                <div className="bg-background/60 border border-sky-500/10 rounded-lg p-3 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <p className="font-bold text-foreground">คำแนะนำ:</p>
                  <p>1. กรุณากรอกข้อมูลหรือทำเครื่องหมาย ✓ ในช่องวงกลม อย่างครบถ้วน</p>
                  <p>
                    2. ข้อมูลของท่านจะถูกเก็บเป็นความลับ และไม่มีการเปิดเผยชื่อหรือข้อมูลส่วนบุคคลใด
                    ๆ โดยไม่ได้รับความยินยอม
                  </p>
                </div>

                {/* ส่วนที่ 1: ข้อมูลส่วนบุคคล */}
                <div className="border border-sky-500/15 rounded-lg p-4 space-y-4 bg-background/40">
                  <h4 className="text-xs font-bold text-sky-700 dark:text-sky-400 border-b border-sky-500/10 pb-1.5">
                    ส่วนที่ 1: ข้อมูลส่วนบุคคล
                  </h4>

                  <div className="grid grid-cols-1 gap-4 text-xs">
                    {/* 1. ชื่อ-นามสกุล */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">1. ชื่อ-นามสกุล *</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          placeholder="ชื่อ"
                          className="h-9 text-xs flex-1"
                          value={personalInfo.first_name}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, first_name: e.target.value })
                          }
                        />
                        <Input
                          placeholder="นามสกุล"
                          className="h-9 text-xs flex-1"
                          value={personalInfo.last_name}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, last_name: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    {/* 2. เพศ */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold block">2. เพศ *</Label>
                      <div className="flex gap-6 items-center">
                        <RadioItem
                          selected={personalInfo.gender === "male"}
                          onClick={() => {
                            setPersonalInfo({ ...personalInfo, gender: "male" });
                            setPreCheck({ ...preCheck, period_today: "no" });
                          }}
                          label="ชาย"
                        />
                        <RadioItem
                          selected={personalInfo.gender === "female"}
                          onClick={() => setPersonalInfo({ ...personalInfo, gender: "female" })}
                          label="หญิง"
                        />
                      </div>
                    </div>

                    {/* 3. อายุ */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">3. อายุ *</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="ระบุอายุ"
                          className="h-9 text-xs w-28"
                          value={personalInfo.age}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, age: e.target.value })
                          }
                        />
                        <span className="text-xs text-muted-foreground font-medium">ปี</span>
                      </div>
                    </div>

                    {/* 4. น้ำหนัก */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">4. น้ำหนัก *</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="ระบุน้ำหนัก"
                          className="h-9 text-xs w-28"
                          value={personalInfo.weight_kg}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, weight_kg: e.target.value })
                          }
                        />
                        <span className="text-xs text-muted-foreground font-medium">กิโลกรัม</span>
                      </div>
                    </div>

                    {/* 5. ส่วนสูง */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">5. ส่วนสูง *</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="ระบุส่วนสูง"
                          className="h-9 text-xs w-28"
                          value={personalInfo.height_cm}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, height_cm: e.target.value })
                          }
                        />
                        <span className="text-xs text-muted-foreground font-medium">เซนติเมตร</span>
                      </div>
                    </div>

                    {/* 6. โรคประจำตัว */}
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold block leading-relaxed">
                        6. คุณมี โรคประจำตัวที่แพทย์เคยวินิจฉัยหรือไม่ (เช่น ภูมิแพ้ หอบหืด
                        ความดันโลหิตสูง ฯลฯ) *
                      </Label>
                      <div className="flex gap-6 items-center">
                        <RadioItem
                          selected={personalInfo.has_chronic_disease === "no"}
                          onClick={() =>
                            setPersonalInfo({
                              ...personalInfo,
                              has_chronic_disease: "no",
                              chronic_disease_details: "",
                            })
                          }
                          label="ไม่มี"
                        />
                        <RadioItem
                          selected={personalInfo.has_chronic_disease === "yes"}
                          onClick={() =>
                            setPersonalInfo({ ...personalInfo, has_chronic_disease: "yes" })
                          }
                          label="มี (โปรดระบุ)"
                        />
                      </div>
                      {personalInfo.has_chronic_disease === "yes" && (
                        <Input
                          placeholder="ระบุโรคประจำตัวและรายละเอียดเพิ่มเติม"
                          className="h-9 text-xs mt-1.5"
                          value={personalInfo.chronic_disease_details}
                          onChange={(e) =>
                            setPersonalInfo({
                              ...personalInfo,
                              chronic_disease_details: e.target.value,
                            })
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* ส่วนที่ 2: การประเมินสุขภาพก่อนการทดลอง */}
                <div className="border border-sky-500/15 rounded-lg p-4 space-y-4 bg-background/40">
                  <h4 className="text-xs font-bold text-sky-700 dark:text-sky-400 border-b border-sky-500/10 pb-1.5">
                    ส่วนที่ 2: การประเมินสุขภาพก่อนการทดลอง
                  </h4>

                  <div className="grid grid-cols-1 gap-4 text-xs">
                    {/* Q1 */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold block">
                        1. เมื่อคืนนี้ (คืนก่อนการทดลอง) ท่านนอนหลับพักผ่อนนานเท่าใด? *
                      </Label>
                      <div className="flex flex-wrap gap-4 items-center pt-1">
                        <RadioItem
                          selected={preCheck.sleep_duration === "less_6h"}
                          onClick={() =>
                            setPreCheck({
                              ...preCheck,
                              sleep_duration: "less_6h",
                              sleep_6_8h: false,
                            })
                          }
                          label="น้อยกว่า 6 ชั่วโมง"
                        />
                        <RadioItem
                          selected={preCheck.sleep_duration === "6_8h"}
                          onClick={() =>
                            setPreCheck({ ...preCheck, sleep_duration: "6_8h", sleep_6_8h: true })
                          }
                          label="ประมาณ 6 - 8 ชั่วโมง"
                        />
                        <RadioItem
                          selected={preCheck.sleep_duration === "more_8h"}
                          onClick={() =>
                            setPreCheck({
                              ...preCheck,
                              sleep_duration: "more_8h",
                              sleep_6_8h: false,
                            })
                          }
                          label="มากกว่า 8 ชั่วโมง"
                        />
                      </div>
                    </div>

                    {/* Q2 */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold block">
                        2. ในวันนี้ ท่านมีไข้ เป็นหวัด หรือรู้สึกไม่สบายตัว (เช่น ปวดหัว ปวดท้อง)
                        หรือไม่? *
                      </Label>
                      <div className="flex gap-6 items-center pt-1">
                        <RadioItem
                          selected={preCheck.sick_today === "yes"}
                          onClick={() =>
                            setPreCheck({ ...preCheck, sick_today: "yes", physio_condition: true })
                          }
                          label="มี"
                        />
                        <RadioItem
                          selected={preCheck.sick_today === "no"}
                          onClick={() =>
                            setPreCheck({
                              ...preCheck,
                              sick_today: "no",
                              physio_condition: preCheck.period_today === "yes",
                            })
                          }
                          label="ไม่มี"
                        />
                      </div>
                    </div>

                    {/* Q3 */}
                    {personalInfo.gender === "female" && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold block">
                          3. (สำหรับผู้เข้าร่วมเพศหญิง) ขณะนี้ท่านอยู่ในช่วงมีประจำเดือนหรือไม่? *
                        </Label>
                        <div className="flex gap-6 items-center pt-1">
                          <RadioItem
                            selected={preCheck.period_today === "yes"}
                            onClick={() =>
                              setPreCheck({
                                ...preCheck,
                                period_today: "yes",
                                physio_condition: true,
                              })
                            }
                            label="ใช่"
                          />
                          <RadioItem
                            selected={preCheck.period_today === "no"}
                            onClick={() =>
                              setPreCheck({
                                ...preCheck,
                                period_today: "no",
                                physio_condition: preCheck.sick_today === "yes",
                              })
                            }
                            label="ไม่ใช่"
                          />
                        </div>
                      </div>
                    )}

                    {/* Q4 Heading */}
                    <div className="pt-2 border-t border-sky-500/10">
                      <Label className="text-xs font-bold text-sky-700 dark:text-sky-400">
                        4. ในช่วง 24 ชั่วโมงที่ผ่านมา ท่านได้ใช้สิ่งต่อไปนี้หรือไม่?
                      </Label>
                    </div>

                    {/* Q4 Sub-questions */}
                    <div className="space-y-3 pl-3 border-l-2 border-sky-500/20">
                      {/* Q4.1 */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold block">
                          4.1 เครื่องดื่มคาเฟอีน (ชา กาแฟ น้ำอัดลม เครื่องดื่มชูกำลัง) *
                        </Label>
                        <div className="flex gap-6 items-center pt-1">
                          <RadioItem
                            selected={preCheck.caffeine_use === "yes"}
                            onClick={() =>
                              setPreCheck({ ...preCheck, caffeine_use: "yes", caffeine_24h: true })
                            }
                            label="ดื่ม"
                          />
                          <RadioItem
                            selected={preCheck.caffeine_use === "no"}
                            onClick={() =>
                              setPreCheck({
                                ...preCheck,
                                caffeine_use: "no",
                                caffeine_24h: preCheck.alcohol_use === "yes",
                              })
                            }
                            label="ไม่ได้ดื่ม"
                          />
                        </div>
                      </div>

                      {/* Q4.2 */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold block">
                          4.2 เครื่องดื่มแอลกอฮอล์ *
                        </Label>
                        <div className="flex gap-6 items-center pt-1">
                          <RadioItem
                            selected={preCheck.alcohol_use === "yes"}
                            onClick={() =>
                              setPreCheck({ ...preCheck, alcohol_use: "yes", caffeine_24h: true })
                            }
                            label="ดื่ม"
                          />
                          <RadioItem
                            selected={preCheck.alcohol_use === "no"}
                            onClick={() =>
                              setPreCheck({
                                ...preCheck,
                                alcohol_use: "no",
                                caffeine_24h: preCheck.caffeine_use === "yes",
                              })
                            }
                            label="ไม่ได้ดื่ม"
                          />
                        </div>
                      </div>

                      {/* Q4.3 */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold block">
                          4.3 สูบบุหรี่ (รวมถึงบุหรี่ไฟฟ้า) *
                        </Label>
                        <div className="flex gap-6 items-center pt-1">
                          <RadioItem
                            selected={preCheck.smoking_use === "yes"}
                            onClick={() =>
                              setPreCheck({ ...preCheck, smoking_use: "yes", smoking_24h: true })
                            }
                            label="สูบ"
                          />
                          <RadioItem
                            selected={preCheck.smoking_use === "no"}
                            onClick={() =>
                              setPreCheck({ ...preCheck, smoking_use: "no", smoking_24h: false })
                            }
                            label="ไม่ได้สูบ"
                          />
                        </div>
                      </div>

                      {/* Q4.4 */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold block">
                          4.4 ยาทุกชนิด (เช่น ยาแก้แพ้ หรือ ยาแก้ปวด) *
                        </Label>
                        <div className="flex gap-6 items-center pt-1">
                          <RadioItem
                            selected={preCheck.meds_use === "yes"}
                            onClick={() =>
                              setPreCheck({ ...preCheck, meds_use: "yes", take_meds: true })
                            }
                            label="ทาน"
                          />
                          <RadioItem
                            selected={preCheck.meds_use === "no"}
                            onClick={() =>
                              setPreCheck({
                                ...preCheck,
                                meds_use: "no",
                                take_meds: false,
                                meds_details: "",
                              })
                            }
                            label="ไม่ได้ทาน"
                          />
                        </div>
                        {preCheck.meds_use === "yes" && (
                          <Input
                            className="h-9 text-xs mt-1.5 max-w-md"
                            placeholder="ระบุชื่อยา/ประเภทประวัติการรักษา"
                            value={preCheck.meds_details}
                            onChange={(e) =>
                              setPreCheck({ ...preCheck, meds_details: e.target.value })
                            }
                          />
                        )}
                      </div>
                    </div>

                    {/* Other Issues */}
                    <div className="space-y-1.5 pt-2 border-t border-sky-500/10">
                      <Label className="text-xs font-semibold">
                        อาการอื่นๆ เพิ่มเติมก่อนเข้าร่วม
                      </Label>
                      <Input
                        className="h-9 text-xs"
                        placeholder="ระบุเพิ่มเติมถ้ามี (เช่น นอนไม่หลับสะสม)"
                        value={preCheck.other_issues}
                        onChange={(e) => setPreCheck({ ...preCheck, other_issues: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* แบบคัดกรองอาการภูมิแพ้ */}
                <div className="border border-primary/20 rounded-lg p-4 space-y-4 bg-accent/25">
                  <h4 className="text-xs font-bold text-primary border-b border-primary/10 pb-1.5 flex items-center gap-1.5">
                    แบบคัดกรองอาการภูมิแพ้
                  </h4>

                  <div className="grid grid-cols-1 gap-4 text-xs">
                    {/* Q1 */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold block leading-relaxed text-foreground">
                        1. ในช่วง 1 เดือนที่ผ่านมา คุณมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1 ข้อ)
                        *
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <CheckboxItem
                          selected={preCheck.allergy_symptoms?.includes("runny_nose") || false}
                          onClick={() => toggleAllergySymptom("runny_nose")}
                          label="น้ำมูกใส"
                          purple
                        />
                        <CheckboxItem
                          selected={preCheck.allergy_symptoms?.includes("sneezing") || false}
                          onClick={() => toggleAllergySymptom("sneezing")}
                          label="จาม"
                          purple
                        />
                        <CheckboxItem
                          selected={
                            preCheck.allergy_symptoms?.includes("nasal_congestion") || false
                          }
                          onClick={() => toggleAllergySymptom("nasal_congestion")}
                          label="คัดจมูก หรือ จมูกตัน"
                          purple
                        />
                        <CheckboxItem
                          selected={preCheck.allergy_symptoms?.includes("itchy_nose") || false}
                          onClick={() => toggleAllergySymptom("itchy_nose")}
                          label="คันจมูก"
                          purple
                        />
                        <div className="sm:col-span-2 border-t border-primary/10 pt-2 mt-1">
                          <CheckboxItem
                            selected={preCheck.allergy_symptoms?.includes("none") || false}
                            onClick={() => toggleAllergySymptom("none")}
                            label="ไม่มีอาการดังกล่าวเลย (ข้ามไปส่วนถัดไป)"
                            purple
                          />
                        </div>
                      </div>
                    </div>

                    {/* Q2 */}
                    {!preCheck.allergy_symptoms?.includes("none") &&
                      (preCheck.allergy_symptoms?.length || 0) > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-primary/10 animate-in fade-in duration-200">
                          <Label className="text-xs font-semibold block leading-relaxed text-foreground">
                            2. โดยเฉลี่ยแล้ว อาการดังกล่าวที่คุณเป็นนั้น มีระยะเวลารวมกันนานเท่าใดใน
                            1 วัน *
                          </Label>
                          <div className="flex flex-wrap gap-4 items-center pt-1">
                            <RadioItem
                              selected={preCheck.allergy_duration === "less_1h"}
                              onClick={() =>
                                setPreCheck({ ...preCheck, allergy_duration: "less_1h" })
                              }
                              label="น้อยกว่า 1 ชั่วโมงต่อวัน"
                              purple
                            />
                            <RadioItem
                              selected={preCheck.allergy_duration === "more_1h"}
                              onClick={() =>
                                setPreCheck({ ...preCheck, allergy_duration: "more_1h" })
                              }
                              label="ประมาณ 1 ชั่วโมง หรือมากกว่าต่อวัน"
                              purple
                            />
                          </div>
                        </div>
                      )}
                  </div>
                </div>

                {/* แบบคัดกรองอาการหอบหืด */}
                <div className="border border-primary/20 rounded-lg p-4 space-y-4 bg-accent/25">
                  <h4 className="text-xs font-bold text-primary border-b border-primary/10 pb-1.5 flex items-center gap-1.5">
                    แบบคัดกรองอาการหอบหืด
                  </h4>

                  <div className="grid grid-cols-1 gap-4 text-xs">
                    {/* Q1 */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold block leading-relaxed text-foreground">
                        1. ในช่วง 12 เดือนที่ผ่านมา คุณเคยมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1
                        ข้อ) *
                      </Label>
                      <div className="space-y-3 pt-1">
                        <CheckboxItem
                          selected={preCheck.asthma_symptoms?.includes("wheezing") || false}
                          onClick={() => toggleAsthmaSymptom("wheezing")}
                          label="หายใจมีเสียงหวีด (Wheezing) หรือเสียงนกหวีดในอก"
                          purple
                        />
                        <CheckboxItem
                          selected={
                            preCheck.asthma_symptoms?.includes("breath_difficulty") || false
                          }
                          onClick={() => toggleAsthmaSymptom("breath_difficulty")}
                          label="หายใจลำบาก หรือ แน่นหน้าอก (โดยไม่ได้เป็นหวัด)"
                          purple
                        />
                        <CheckboxItem
                          selected={preCheck.asthma_symptoms?.includes("night_cough") || false}
                          onClick={() => toggleAsthmaSymptom("night_cough")}
                          label="มีอาการไอในตอนกลางคืน (โดยไม่ได้เป็นหวัด)"
                          purple
                        />
                        <div className="border-t border-primary/10 pt-2 mt-1">
                          <CheckboxItem
                            selected={preCheck.asthma_symptoms?.includes("none") || false}
                            onClick={() => toggleAsthmaSymptom("none")}
                            label="ไม่มีอาการดังกล่าวเลย (ข้ามไปส่วนถัดไป)"
                            purple
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  <ArrowLeft className="size-4 mr-1" /> ย้อนกลับ
                </Button>
                <Button
                  onClick={handleSavePreCheck}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  บันทึกคัดกรอง &amp; ดำเนินการประเมินช่วงพัก <ArrowRight className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: Rest Interval Evaluations (Rounds 1–4) */}
          {step === 4 && (
            <div className="space-y-4">
              {activeRoundToEdit === null ? (
                // ROUND OVERVIEW SCREEN
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                      <Clock className="size-4 text-primary" />
                      ส่วนที่ 3 การประเมินความรู้สึกระหว่างพักการทดลอง (4 รอบ)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((rNum) => {
                      const saved = isRoundSaved(rNum);
                      const prevSaved = rNum === 1 || isRoundSaved(rNum - 1);
                      const data = (session as any)[`section${rNum}`];

                      return (
                        <div
                          key={rNum}
                          className={`rounded-lg border p-4 transition-all shadow-xs flex flex-col justify-between ${
                            saved
                              ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10"
                              : prevSaved
                                ? "border-primary/20 bg-card hover:border-primary/40"
                                : "opacity-60 bg-muted/30 pointer-events-none"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                รอบที่ {rNum}
                              </span>
                              {saved ? (
                                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 text-[10px] py-0.5 px-2 font-semibold">
                                  <Check className="size-3" /> บันทึกแล้ว
                                </Badge>
                              ) : prevSaved ? (
                                <Badge
                                  variant="outline"
                                  className="text-primary border-primary/30 text-[10px] py-0.5 px-2 font-semibold"
                                >
                                  พร้อมกรอกข้อมูล
                                </Badge>
                              ) : (
                                <Badge
                                  variant="secondary"
                                  className="text-muted-foreground text-[10px] py-0.5 px-2 font-semibold"
                                >
                                  <Lock className="size-3 mr-0.5 inline" /> ยังไม่ถึงรอบ
                                </Badge>
                              )}
                            </div>

                            <div className="mt-3 min-h-[50px] flex flex-col justify-center">
                              {saved ? (
                                <div className="text-xs space-y-1.5">
                                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                                    ระดับความสบาย:{" "}
                                    <span className="text-sm font-bold text-primary">
                                      {data.comfort_rating}
                                    </span>{" "}
                                    / 5
                                  </div>
                                  {data.start_time && data.end_time && (
                                    <div className="text-[11px] text-muted-foreground mt-0.5">
                                      ช่วงเวลา:{" "}
                                      <span className="font-semibold text-foreground">
                                        {data.start_time} - {data.end_time} น.
                                      </span>
                                    </div>
                                  )}
                                  {data.symptoms && data.symptoms.length > 0 && (
                                    <div className="text-[11px] text-muted-foreground flex flex-wrap gap-1 mt-1">
                                      <span>อาการ:</span>
                                      {data.symptoms.map((s: string) => (
                                        <span
                                          key={s}
                                          className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-medium border border-border/40"
                                        >
                                          {s}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {data.other_symptoms && (
                                    <div className="text-[11px] text-muted-foreground mt-1">
                                      เพิ่มเติม:{" "}
                                      <span className="font-mono">{data.other_symptoms}</span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground">
                                  ยังไม่มีการบันทึกข้อมูลผลประเมินในรอบนี้
                                </p>
                              )}
                            </div>
                          </div>

                          {prevSaved && (
                            <div className="mt-4">
                              <Button
                                size="sm"
                                variant={saved ? "outline" : "default"}
                                className="w-full text-xs font-bold py-2 h-9 cursor-pointer gap-1.5 shadow-xs"
                                onClick={() => {
                                  const rKey = `section${rNum}` as
                                    "section1" | "section2" | "section3" | "section4";
                                  if (saved) {
                                    setSections({
                                      ...sections,
                                      [rKey]: {
                                        comfort: data.comfort_rating ?? 3,
                                        symptoms: data.symptoms ?? [],
                                        other: data.other_symptoms ?? "",
                                        startTime: data.start_time ?? "",
                                        endTime: data.end_time ?? "",
                                      },
                                    });
                                  } else {
                                    const prevData = (session as any)[`section${rNum - 1}`];
                                    const defaultStart =
                                      rNum > 1 && prevData?.end_time
                                        ? prevData.end_time
                                        : new Date().toLocaleTimeString("en-GB", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          });
                                    setSections({
                                      ...sections,
                                      [rKey]: {
                                        comfort: 3,
                                        symptoms: [],
                                        other: "",
                                        startTime: defaultStart,
                                        endTime: add15Minutes(defaultStart),
                                      },
                                    });
                                  }
                                  setActiveRoundToEdit(rNum);
                                }}
                              >
                                {saved ? (
                                  <>
                                    <Pencil className="size-3 mr-1 inline" /> แก้ไขข้อมูลรอบที่{" "}
                                    {rNum}
                                  </>
                                ) : (
                                  <>
                                    <Plus className="size-3 mr-1 inline" /> เพิ่มรอบที่ {rNum}
                                  </>
                                )}
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-6 border-t mt-4 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="text-xs text-muted-foreground text-left leading-relaxed">
                      <span className="font-bold text-primary flex items-center gap-1 mb-0.5">
                        <Info className="size-3.5 text-primary" /> คำแนะนำในการเก็บบันทึก:
                      </span>
                      สามารถปิดหน้าต่างนี้เพื่อสลับหน้าจอไปทำงานอื่นๆ ได้ทุกเมื่อ
                      ข้อมูลรอบที่บันทึกเสร็จเรียบร้อยแล้วจะไม่สูญหาย
                    </div>
                    <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
                      <Button
                        variant="ghost"
                        onClick={() => setStep(3)}
                        className="text-xs font-semibold gap-1"
                      >
                        <ArrowLeft className="size-3.5" /> ย้อนกลับ
                      </Button>
                      <Button variant="outline" onClick={onClose} className="text-xs font-semibold">
                        ปิดหน้าต่างนี้ (บันทึกค้างไว้)
                      </Button>
                      <Button
                        disabled={!isRoundSaved(1)}
                        onClick={() => setStep(5)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5"
                      >
                        <CheckCircle2 className="size-3.5" /> สรุปและสิ้นสุดการทดลอง (Conclude)
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                // ACTIVE ROUND EDIT FORM
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                      <Clock className="size-4 text-primary" />
                      กรอกผลประเมินความรู้สึกระหว่างพักการทดลอง (รอบที่ {activeRoundToEdit})
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs font-semibold cursor-pointer h-7"
                      onClick={() => setActiveRoundToEdit(null)}
                    >
                      ย้อนกลับหน้ารวม
                    </Button>
                  </div>

                  <div className="bg-sky-500/5 border border-sky-500/10 rounded-lg p-3 text-[11px] space-y-2 leading-relaxed text-muted-foreground">
                    <p className="font-bold text-foreground text-xs text-sky-800 dark:text-sky-400">
                      หลังจากการเก็บข้อมูลทางสรีรวิทยาในแต่ละห้องทดลอง
                      ท่านมีความรู้สึกถึงสภาวะสบายในระดับใด
                    </p>
                    <p className="font-semibold text-foreground text-[11px]">
                      ระดับสภาวะสบาย และ คำอธิบาย:
                    </p>
                    <div className="space-y-1.5 border-t border-sky-500/10 pt-2">
                      <div className="flex gap-2 items-start">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded text-[10px] w-24 text-center shrink-0">
                          ระดับ 5 (สบายมาก)
                        </span>
                        <span>
                          รู้สึกสบายตัวมากเป็นพิเศษ รู้สึกว่าอากาศในห้องสะอาดและสดชื่นมาก
                          หายใจโล่งโปร่งสบาย ส่งผลให้รู้สึกผ่อนคลายอย่างชัดเจน
                        </span>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="font-bold text-sky-600 dark:text-sky-400 bg-sky-500/10 px-1 py-0.5 rounded text-[10px] w-24 text-center shrink-0">
                          ระดับ 4 (สบาย)
                        </span>
                        <span>
                          รู้สึกสบายตัว รู้สึกว่าอากาศในห้องดีหรือสะอาด หายใจได้สะดวก
                          ไม่รู้สึกถึงสิ่งรบกวนใด ๆ
                        </span>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="font-bold text-slate-600 dark:text-slate-400 bg-slate-500/10 px-1 py-0.5 rounded text-[10px] w-24 text-center shrink-0">
                          ระดับ 3 (ปกติ)
                        </span>
                        <span>
                          รู้สึกเป็นกลาง ไม่รู้สึกว่าสิ่งแวดล้อมในห้องดีหรือแย่เป็นพิเศษ
                          ไม่ได้รู้สึกสบาย แต่ก็ไม่ได้รู้สึกถึงสิ่งรบกวนที่ชัดเจน
                        </span>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1 py-0.5 rounded text-[10px] w-24 text-center shrink-0">
                          ระดับ 2 (ไม่สบาย)
                        </span>
                        <span>
                          รู้สึกไม่สบายตัว เริ่มรับรู้ได้ถึงสิ่งรบกวนในสิ่งแวดล้อม เช่น
                          รู้สึกอากาศไม่สะอาด เริ่มคอแห้ง หรือรู้สึกระคายเคืองเล็กน้อย แต่ยังพอทนได้
                        </span>
                      </div>
                      <div className="flex gap-2 items-start">
                        <span className="font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 px-1 py-0.5 rounded text-[10px] w-24 text-center shrink-0">
                          ระดับ 1 (ไม่สบายมาก)
                        </span>
                        <span>
                          รู้สึกไม่สบายตัวอย่างรุนแรง สิ่งแวดล้อมในห้อง เช่น อากาศหรือฝุ่น
                          รบกวนต่อร่างกายอย่างชัดเจน เช่น คัดจมูกหรือจมูกตัน ระคายเคืองตาหรือจมูก
                          อย่างมาก หรือไอหรือจาม จนอยากออกจากห้องทดลอง
                        </span>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const rKey = `section${activeRoundToEdit}` as
                      "section1" | "section2" | "section3" | "section4";
                    const currentData = sections[rKey];

                    return (
                      <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-4 bg-muted/20 p-4 rounded-lg border">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                              เวลาเริ่มต้นเก็บบันทึก *
                            </Label>
                            <Input
                              type="time"
                              value={currentData.startTime}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSections({
                                  ...sections,
                                  [rKey]: {
                                    ...currentData,
                                    startTime: val,
                                    endTime: add15Minutes(val),
                                  },
                                });
                              }}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                              เวลาสิ้นสุดเก็บบันทึก (อัตโนมัติ +15 นาที)
                            </Label>
                            <Input
                              type="time"
                              value={currentData.endTime}
                              disabled
                              className="bg-muted/50 cursor-not-allowed"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-semibold">
                            ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ {activeRoundToEdit}) *
                          </Label>
                          <div className="flex items-center justify-between gap-4 max-w-lg bg-muted/30 p-4 rounded-lg border">
                            <span className="text-xs text-muted-foreground">ไม่สบายมาก</span>
                            <div className="flex gap-3">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() =>
                                    setSections({
                                      ...sections,
                                      [rKey]: { ...currentData, comfort: n },
                                    })
                                  }
                                  className={`size-10 rounded-full border text-sm font-semibold transition-all ${
                                    currentData.comfort === n
                                      ? "bg-primary text-primary-foreground border-primary scale-110"
                                      : "bg-card text-foreground hover:bg-muted"
                                  }`}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                            <span className="text-xs text-muted-foreground">สบายมาก</span>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2">
                          <Label className="text-sm font-semibold">
                            อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ) *
                          </Label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {[
                              "มีน้ำมูกใส",
                              "คัดจมูกหรือจมูกตัน",
                              "จาม",
                              "ระคายเคืองจมูกหรือตา",
                              "ไม่มีอาการใด ๆ",
                            ].map((sym) => {
                              const isChecked = currentData.symptoms.includes(sym);
                              return (
                                <label
                                  key={sym}
                                  className={`flex items-center gap-2.5 rounded-md border p-3 cursor-pointer hover:bg-accent/40 transition-colors ${
                                    isChecked ? "border-primary bg-primary/5" : "bg-card"
                                  }`}
                                >
                                  <Checkbox
                                    checked={isChecked}
                                    onCheckedChange={() => toggleSymptom(rKey, sym)}
                                  />
                                  <span className="text-sm">{sym}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-2">
                          <Label className="text-sm font-semibold">
                            รู้สึกอื่น ๆ ใน Section {activeRoundToEdit} (โปรดระบุ)
                          </Label>
                          <Input
                            placeholder="ระบุความรู้สึกเจ็บป่วยหรือความต้องการอื่นๆ เพิ่มเติม..."
                            value={currentData.other}
                            onChange={(e) =>
                              setSections({
                                ...sections,
                                [rKey]: { ...currentData, other: e.target.value },
                              })
                            }
                          />
                        </div>

                        <div className="flex justify-between pt-4 border-t mt-4">
                          <Button variant="ghost" onClick={() => setActiveRoundToEdit(null)}>
                            <ArrowLeft className="size-4 mr-1" /> ย้อนกลับหน้ารวม
                          </Button>
                          <Button
                            onClick={handleSaveStep4Round}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5"
                          >
                            บันทึกรอบที่ {activeRoundToEdit} <Check className="size-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: End Experiment & Post-Evaluation */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="text-center py-4 border-b">
                <h3 className="text-base font-bold text-foreground">
                  ฟอร์มประเมินหลังการทดลอง (Post-Experiment Evaluation)
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-lg mx-auto">
                  โปรดช่วยอาสาสมัครกรอกแบบประเมินความพึงพอใจการเข้าร่วมการทดลองครั้งนี้ก่อนกดปุ่มสิ้นสุดเซสชัน
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left column: Date & Ratings */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      วันที่เข้าร่วมการทดลอง *
                    </Label>
                    <Input
                      type="date"
                      value={postEval.trial_date}
                      onChange={(e) => setPostEval({ ...postEval, trial_date: e.target.value })}
                      className="w-full text-sm font-semibold max-w-xs"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b pb-1">
                      ความพึงพอใจการเข้าร่วมการทดลอง (1 = น้อยสุด, 5 = มากสุด)
                    </div>
                    <div className="space-y-2">
                      {[
                        { key: "convenience", label: "ความสะดวกสบายในการเข้าร่วมการทดลอง" },
                        { key: "understanding", label: "ความเข้าใจในขั้นตอนการทดลอง" },
                        {
                          key: "duration_appropriateness",
                          label: "ความเหมาะสมของระยะเวลาในการทดลอง",
                        },
                        { key: "safety_feeling", label: "ความรู้สึกปลอดภัยตลอดการทดลอง" },
                        { key: "overall_satisfaction", label: "ความพึงพอใจโดยรวมต่อการทดลอง" },
                      ].map((q) => (
                        <div
                          key={q.key}
                          className="p-3 bg-muted/20 border border-border/40 rounded-lg flex items-center justify-between gap-3"
                        >
                          <span className="text-xs font-semibold text-foreground leading-snug">
                            {q.label} *
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {[1, 2, 3, 4, 5].map((val) => {
                              const isSelected = (postEval as any)[q.key] === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setPostEval({ ...postEval, [q.key]: val })}
                                  className={`size-8 rounded-full text-xs font-bold transition-all border cursor-pointer grid place-items-center ${
                                    isSelected
                                      ? "bg-primary border-primary text-primary-foreground scale-105 shadow-xs"
                                      : "bg-background border-border text-muted-foreground hover:bg-muted/50"
                                  }`}
                                >
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right column: Comments and Internal Notes */}
                <div className="space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        ท่านมีข้อคิดเห็นหรือคำแนะนำเพิ่มเติมสำหรับทีมวิจัยหรือไม่ อย่างไร
                      </Label>
                      <Textarea
                        placeholder="ระบุข้อคิดเห็นหรือคำแนะนำเพิ่มเติมเพื่อการวิจัยที่ดียิ่งขึ้น..."
                        rows={3}
                        value={postEval.suggestions}
                        onChange={(e) => setPostEval({ ...postEval, suggestions: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-primary uppercase tracking-wider">
                        บันทึกความคิดเห็นหรือสังเกตการณ์เพิ่มเติมของนักวิจัย
                      </Label>
                      <Textarea
                        placeholder="ระบุอาการเพิ่มเติม ผลวิเคราะห์เบื้องต้น หรือข้อสังเกตอื่นๆ ในระหว่างช่วงเวลาทดลองทำวิจัยของอาสาสมัครคนนี้..."
                        rows={4}
                        value={endNotes}
                        onChange={(e) => setEndNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 p-3 rounded-lg flex items-start gap-2.5">
                    <CheckCircle2 className="size-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                      เมื่อกรอกข้อมูลเสร็จเรียบร้อยแล้ว
                      กดปุ่มด้านล่างเพื่อบันทึกและปิดเซสชันการทดลอง อาสาสมัครคนนี้จะเปลี่ยนสถานะเป็น
                      "เสร็จสิ้น" ทันที
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setStep(4);
                    setRound(4);
                  }}
                >
                  <ArrowLeft className="size-4 mr-1" /> ย้อนกลับไปแก้ไข
                </Button>
                <Button
                  variant="default"
                  onClick={handleConclude}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  บันทึกและสิ้นสุดการทดลอง <Check className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
