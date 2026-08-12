import { useState, useEffect, Fragment, Component, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APPS_SCRIPT_TEMPLATE } from "@/lib/apps-script-template";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Check,
  Search,
  X,
  FolderOpen,
  FileText,
  User,
  Phone,
  Trash2,
  Edit,
  Plus,
  Folder,
  Filter,
  Heart,
  Activity,
  ClipboardList,
  Info,
  Calendar,
  Users,
  Target,
  Eye,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  Code2,
  Loader2,
  CreditCard,
  FileSpreadsheet,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ALLERGY_SYMPTOMS, AVAILABLE_TIMES, type AvailableTime } from "@/lib/form-constants";

// Custom BMI Categorization Helper (3 levels matching the new requirement)
const formatTime = (val: any) => {
  if (val === undefined || val === null || val === "" || String(val).trim() === "" || String(val).trim() === "-") return "-";
  const s = String(val).trim();
  if (s.indexOf("'") === 0) return s;
  const num = Number(s);
  if (!isNaN(num) && num > 0 && num < 1) {
    const totalSeconds = Math.round(num * 86400);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const hStr = hours < 10 ? `0${hours}` : `${hours}`;
    const mStr = mins < 10 ? `0${mins}` : `${mins}`;
    return `'${hStr}:${mStr}`;
  }
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) {
    return `'${s}`;
  }
  return s;
};

function getBmiCategory(bmi: number | null) {
  if (!bmi)
    return {
      key: "unknown",
      label: "ไม่ระบุ",
      badge: "bg-muted text-muted-foreground border-muted",
    };
  if (bmi < 18.5)
    return {
      key: "underweight",
      label: "Underweight",
      badge:
        "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800/40",
    };
  if (bmi < 25.0)
    return {
      key: "normal",
      label: "Normal",
      badge:
        "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40",
    };
  return {
    key: "overweight",
    label: "Overweight",
    badge:
      "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40",
  };
}

function parseAllergySymptoms(arr: any) {
  if (!Array.isArray(arr) || arr.length === 0) return "-";
  return arr
    .map((s: string) => {
      if (s === "runny_nose") return "น้ำมูกใส";
      if (s === "sneezing") return "จาม";
      if (s === "nasal_congestion") return "คัดจมูก";
      if (s === "itchy_nose") return "คันจมูก";
      if (s === "none") return "ไม่มีอาการ";
      return s;
    })
    .join(", ");
}

function parseAsthmaSymptoms(arr: any) {
  if (!Array.isArray(arr) || arr.length === 0) return "-";
  return arr.map((s: string) => {
    if (s === "wheezing") return "หายใจมีเสียงหวีด";
    if (s === "breath_difficulty") return "หายใจลำบาก/แน่นหน้าอก";
    if (s === "night_cough") return "ไอแห้งกลางคืน";
    if (s === "none") return "ไม่มีอาการ";
    return s;
  });
}

function formatDateSafe(dateVal: any, options?: Intl.DateTimeFormatOptions, defaultStr = "-") {
  if (!dateVal) return defaultStr;
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return defaultStr;
    return d.toLocaleDateString("th-TH", options);
  } catch (e) {
    return defaultStr;
  }
}

function formatTimeSafe(dateVal: any, options?: Intl.DateTimeFormatOptions, defaultStr = "-") {
  if (!dateVal) return defaultStr;
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return defaultStr;
    return d.toLocaleTimeString("th-TH", options);
  } catch (e) {
    return defaultStr;
  }
}

class SafeDialogContent extends Component<
  { children: ReactNode; onClose?: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("Subject Folder Render Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center space-y-4">
          <h3 className="text-base font-bold text-destructive">
            เกิดข้อผิดพลาดในการโหลดรายละเอียดของแฟ้มนี้
          </h3>
          <p className="text-xs text-muted-foreground">
            {this.state.error?.message || "ไม่สามารถแสดงผลข้อมูลในแฟ้มประวัตินี้ได้"}
          </p>
          {this.state.error?.stack && (
            <pre className="p-3 bg-destructive/10 text-destructive text-[10px] rounded-lg text-left overflow-x-auto max-h-40 whitespace-pre-wrap font-mono">
              {this.state.error.stack}
            </pre>
          )}
          <div className="flex justify-center gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              ลองใหม่อีกครั้ง
            </Button>
            {this.props.onClose && (
              <Button size="sm" variant="secondary" onClick={this.props.onClose}>
                ปิดแฟ้ม
              </Button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const Route = createFileRoute("/_authenticated/admin/subjects")({
  validateSearch: (search: Record<string, unknown>): { subjectId?: string } => {
    return {
      subjectId: typeof search?.subjectId === "string" ? search.subjectId : undefined,
    };
  },
  component: SubjectsPage,
});

function SubjectsPage() {
  const navigate = useNavigate();
  const searchParams = Route.useSearch();
  const subjectIdFromSearch = searchParams?.subjectId;
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("approved");
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [bmiFilter, setBmiFilter] = useState<string>("all");
  const [allergyFilter, setAllergyFilter] = useState<string>("all");
  const [subjectTypeFilter, setSubjectTypeFilter] = useState<string>("all");
  const [selectedFolderSubject, setSelectedFolderSubject] = useState<any | null>(null);
  const [detailTab, setDetailTab] = useState<"personal" | "before" | "during">("personal");
  const [vitalsFor, setVitalsFor] = useState<{ id: string; name: string } | null>(null);
  const [drillDownLevel, setDrillDownLevel] = useState<"gender" | "allergy" | "bmi">("gender");
  const [selectedGender, setSelectedGender] = useState<string | null>(null);
  const [selectedAllergy, setSelectedAllergy] = useState<string | null>(null);
  const [editingVital, setEditingVital] = useState<any | null>(null);
  const [vW, setVW] = useState("");
  const [vH, setVH] = useState("");
  const [vSys, setVSys] = useState("");
  const [vDia, setVDia] = useState("");
  const [vHr, setVHr] = useState("");
  const [vVisitNum, setVVisitNum] = useState("");
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [subjectFormOpen, setSubjectFormOpen] = useState(false);

  // Quota Summary States & Queries
  const [quotaOpen, setQuotaOpen] = useState(false);
  const [quotaDraft, setQuotaDraft] = useState<Record<string, number>>({});

  // Approve Subject States
  const [approveOpen, setApproveOpen] = useState(false);
  const [approveSubject, setApproveSubject] = useState<any | null>(null);
  const [approveCode, setApproveCode] = useState("");
  const [approveType, setApproveType] = useState("internal");

  const { data: quotaRows = [] } = useQuery({
    queryKey: ["quota-summary"],
    queryFn: async () => {
      const { data } = await supabase
        .from("quota_summary")
        .select("*")
        .order("gender")
        .order("bmi_category");
      return data ?? [];
    },
  });

  const updateQuota = useMutation({
    mutationFn: async (input: {
      gender: string;
      bmi_category: string;
      allergy_group: string;
      target_count: number;
    }) => {
      const { error } = await supabase
        .from("quota_config")
        .update({ target_count: input.target_count })
        .match({
          gender: input.gender,
          bmi_category: input.bmi_category,
          allergy_group: input.allergy_group,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตโควตาแล้ว");
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Subject Form States
  const [title, setTitle] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [age, setAge] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [phone, setPhone] = useState("");
  const [contactChannel, setContactChannel] = useState("");
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [allergyGroup, setAllergyGroup] = useState<"allergic" | "non_allergic">("non_allergic");
  const [allergyDiagnosed, setAllergyDiagnosed] = useState("");
  const [allergySymptoms, setAllergySymptoms] = useState<string[]>([]);
  const [symptomFrequency, setSymptomFrequency] = useState("");
  const [lifeImpact, setLifeImpact] = useState("");
  const [antihistamineUse, setAntihistamineUse] = useState("");
  const [respiratoryDisease, setRespiratoryDisease] = useState("");
  const [smoking, setSmoking] = useState("never");
  const [subjectStatus] = useState<string>("approved");
  const [subjectCode, setSubjectCode] = useState("");
  const [subjectType, setSubjectType] = useState<string>("external");
  const [birthDate, setBirthDate] = useState("");
  const [bmiNotes, setBmiNotes] = useState("");

  // Environmental Survey
  const [currentAddress, setCurrentAddress] = useState("");
  const [hometownAddress, setHometownAddress] = useState("");
  const [residenceDuration, setResidenceDuration] = useState("");
  const [windowFrequency, setWindowFrequency] = useState("");
  const [hometownMatch, setHometownMatch] = useState("");
  const [acFrequency, setAcFrequency] = useState("");
  const [airPurifierUse, setAirPurifierUse] = useState("");
  const [airPurifierHours, setAirPurifierHours] = useState("");
  const [filterChangeFrequency, setFilterChangeFrequency] = useState("");
  const [filterChangeOther, setFilterChangeOther] = useState("");
  const [smokingStatus, setSmokingStatus] = useState("");
  const [smokingDuration, setSmokingDuration] = useState("");
  const [familySmoking, setFamilySmoking] = useState("");
  const [medicalDiagnosisRespiratory, setMedicalDiagnosisRespiratory] = useState("");
  const [medicalDiagnosisDetails, setMedicalDiagnosisDetails] = useState("");

  const [folderSurveyDialogOpen, setFolderSurveyDialogOpen] = useState(false);
  const [folderPersonalDialogOpen, setFolderPersonalDialogOpen] = useState(false);
  const [folderBankDialogOpen, setFolderBankDialogOpen] = useState(false);
  const [folderHealthDialogOpen, setFolderHealthDialogOpen] = useState(false);

  // Bank Account Details for External Subjects
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [promptpayNumber, setPromptpayNumber] = useState("");

  // Google Sheets Sync States
  const [googleSheetOpen, setGoogleSheetOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [googleSheetUrl, setGoogleSheetUrl] = useState(
    typeof window !== "undefined" ? localStorage.getItem("srm_google_sheet_url") || "" : "",
  );
  const [syncingSheet, setSyncingSheet] = useState(false);

  const resetForm = () => {
    setTitle("");
    setFirstName("");
    setLastName("");
    setNickname("");
    setGender("male");
    setAge("");
    setWeightKg("");
    setHeightCm("");
    setPhone("");
    setContactChannel("");
    setAvailableTimes([]);
    setAllergyGroup("non_allergic");
    setAllergyDiagnosed("");
    setAllergySymptoms([]);
    setSymptomFrequency("");
    setLifeImpact("");
    setAntihistamineUse("");
    setRespiratoryDisease("");
    setSmoking("never");
    setSubjectCode("");
    setSubjectType("external");
    setBankName("");
    setBankAccountNumber("");
    setBankAccountName("");
    setPromptpayNumber("");
    setBirthDate("");
    setBmiNotes("");
    setCurrentAddress("");
    setHometownAddress("");
    setResidenceDuration("");
    setWindowFrequency("");
    setHometownMatch("");
    setAcFrequency("");
    setAirPurifierUse("");
    setAirPurifierHours("");
    setFilterChangeFrequency("");
    setFilterChangeOther("");
    setSmokingStatus("");
    setSmokingDuration("");
    setFamilySmoking("");
    setMedicalDiagnosisRespiratory("");
    setMedicalDiagnosisDetails("");
  };

  const openFolderSurveyEdit = (subject: any) => {
    if (!subject) return;
    setCurrentAddress(subject.current_address || "");
    setHometownAddress(subject.hometown_address || "");
    setResidenceDuration(subject.residence_duration || "");
    setWindowFrequency(subject.window_frequency || "");

    let sn: any = {};
    if (subject.notes) {
      try {
        sn = typeof subject.notes === "string" ? JSON.parse(subject.notes) : subject.notes;
      } catch (e) {}
    }
    setHometownMatch(sn.hometown_match || "");
    setAcFrequency(sn.ac_frequency || "");
    setAirPurifierUse(sn.air_purifier_use || "");
    setAirPurifierHours(sn.air_purifier_hours || "");
    setFilterChangeFrequency(sn.filter_change_frequency || "");
    setFilterChangeOther(sn.filter_change_other || "");
    setSmokingStatus(sn.smoking_status || subject.smoking || "");
    setSmokingDuration(sn.smoking_duration || "");
    setFamilySmoking(sn.family_smoking || "");
    setMedicalDiagnosisRespiratory(sn.medical_diagnosis_respiratory || "");
    setMedicalDiagnosisDetails(sn.medical_diagnosis_details || "");

    setFolderSurveyDialogOpen(true);
  };

  const openFolderPersonalEdit = (subject: any) => {
    if (!subject) return;
    setTitle(subject.title || "");
    setFirstName(subject.first_name || "");
    setLastName(subject.last_name || "");
    setNickname(subject.nickname || "");
    setGender(subject.gender || "male");
    setAge(String(subject.age || ""));
    setWeightKg(String(subject.weight_kg || ""));
    setHeightCm(String(subject.height_cm || ""));
    setPhone(subject.phone || "");
    setContactChannel(subject.contact_channel || "");
    setAvailableTimes(Array.isArray(subject.available_times) ? subject.available_times : []);
    setSubjectCode(subject.subject_code || "");
    setSubjectType(subject.subject_type || "external");
    setBirthDate(subject.birth_date || "");
    setBmiNotes(subject.bmi_notes || "");
    setCurrentAddress(subject.current_address || "");
    setFolderPersonalDialogOpen(true);
  };

  const openFolderBankEdit = (subject: any) => {
    if (!subject) return;
    setBankName(subject.bank_name || "");
    setBankAccountNumber(subject.bank_account_number || "");
    setBankAccountName(subject.bank_account_name || "");
    setPromptpayNumber(subject.promptpay_number || "");
    setFolderBankDialogOpen(true);
  };

  const openFolderHealthEdit = (subject: any) => {
    if (!subject) return;
    setAllergyGroup(subject.allergy_group || "non_allergic");
    setAllergyDiagnosed(subject.allergy_diagnosed || "");
    setAllergySymptoms(Array.isArray(subject.allergy_symptoms) ? subject.allergy_symptoms : []);
    setSymptomFrequency(subject.symptom_frequency || "");
    setLifeImpact(subject.life_impact || "");
    setAntihistamineUse(subject.antihistamine_use || "");
    setRespiratoryDisease(subject.respiratory_disease || "");
    setSmoking(subject.smoking || "never");
    setFolderHealthDialogOpen(true);
  };

  const escapeCSV = (val: any) => {
    if (val === undefined || val === null || val === "" || String(val).trim() === "") return "-";
    const str = String(val).replace(/"/g, '""');
    if (str.includes(",") || str.includes("\n") || str.includes("\r") || str.includes('"')) {
      return `"${str}"`;
    }
    return str;
  };

  const downloadCSV = (headers: string[], dataRows: string[][], filename: string) => {
    // Add UTF-8 BOM for Thai language compatibility in Excel
    const csvContent =
      "\uFEFF" + [headers.join(",")].concat(dataRows.map((r) => r.join(","))).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportSubjects = () => {
    const approvedRows = (rows ?? []).filter(
      (r: any) => r.status === "approved" || r.status === "completed",
    );

    const headers = [
      "รหัสผู้เข้าร่วม",
      "ประเภท",
      "ชื่อ-สกุล",
      "ผลการคัดกรองผู้สมัคร",
      "สถานะการเข้าทดลอง",
      "สถานะการทำฟอร์ม ข้อมูลสัมผัสฝุ่น",
      "วันที่เข้ารับการทดลอง",
      "เวลาที่เข้ารับการทดลอง",
      "เพศกำเนิด",
      "อายุ (ปี)",
      "น้ำหนัก (กิโลกรัม)",
      "น้ำหนัก ณ ห้องทดลอง",
      "ส่วนสูง (เซนติเมตร)",
      "BMI(kg/m2)",
      "วัน/เดือน/ปี เกิด (ปี ค.ศ.)",
      "แปลผล BMI",
      "หมายเหตุเกณฑ์ BMI",
      "ท่าน เคยมีหรือมีอาการหอบ/หอบหืด หรือไม่",
      "ท่านมีอาการแพ้ฝุ่นหรือเป็นโรคภูมิแพ้หรือไม่",
      "หากท่านมีอาการแพ้ฝุ่นหรือเป็นโรคภูมิแพ้ ให้ระบุสภาพแวดล้อมที่ท่านอาศัยหรือเคยอาศัยว่ามีแหล่งกำเนิดฝุ่นมาจากที่ใด",
      "ท่านมีโรคประจำตัวหรือประวัติการเจ็บป่วย ที่เกี่ยวข้องกับระบบประสาท หรือระบบหัวใจและหลอดเลือด เช่น โรคหัวใจ ความดันโลหิตสูง หรือไม่",
      "(ถ้ามี) โรคประจำตัวของท่านคือโรคอะไร",
      "ที่อยู่ปัจจุบัน",
      "ภูมิลำเนาเดิม",
      "ภูมิลำเนาตรงกับที่อยู่ปัจจุบัน",
      "ระยะเวลาพำนักในปัจจุบัน",
      "ความถี่การเปิดหน้าต่าง",
      "การใช้งานเครื่องปรับอากาศ",
      "การใช้งานเครื่องฟอกอากาศ",
      "ชั่วโมงการใช้เครื่องฟอกอากาศ",
      "ความถี่การเปลี่ยนแผ่นกรอง",
      "ประวัติการสูบบุหรี่",
      "ระยะเวลาการสูบ",
      "บุคคลในบ้านสูบบุหรี่",
      "อาการเมื่อสัมผัสฝุ่น/มลพิษ",
      "ความบ่อยของอาการภูมิแพ้",
      "ผลกระทบของอาการต่อการดำเนินชีวิต",
      "การใช้ยาแก้แพ้",
      "ยอมรับเพื่อปฏิบัติตามคำชี้แจงหรือไม่",
      "เบอร์โทรศัพท์ที่ติดต่อได้สะดวก",
      "ช่องทางการติดต่ออื่น ๆ",
      "หลายเลขบัญชีธนาคาร",
    ];

    const dataRows = approvedRows.map((r: any) => {
      const sortedVitals = [...(r.vitals || [])].sort(
        (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
      );
      const latestVital = sortedVitals[0] || {};

      const sortedSessions = [...(r.lab_sessions || [])].sort(
        (a: any, b: any) =>
          (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
            ? 0
            : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
          (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
            ? 0
            : new Date(a.scheduled_at || a.created_at || 0).getTime()),
      );
      const latestSession = sortedSessions[0] || {};

      let sessionDate = "-";
      let sessionTime = "-";
      if (latestSession.scheduled_at) {
        const d = new Date(latestSession.scheduled_at);
        sessionDate = d.toLocaleDateString("th-TH", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        sessionTime = d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น.";
      }

      const bmiCat = getBmiCategory(r.bmi);

      let surveyNotes: any = {};
      if (r.notes) {
        try {
          surveyNotes = typeof r.notes === "string" ? JSON.parse(r.notes) : r.notes;
        } catch (e) {}
      }

      let pollutionSymptomsStr = "-";
      if (r.pollution_symptoms) {
        try {
          const parsed =
            typeof r.pollution_symptoms === "string"
              ? JSON.parse(r.pollution_symptoms)
              : r.pollution_symptoms;
          if (Array.isArray(parsed) && parsed.length > 0) {
            pollutionSymptomsStr = parsed.join(", ");
          }
        } catch (e) {}
      }

      const hasCardioVal =
        surveyNotes.medical_diagnosis_respiratory || r.respiratory_disease ? "มี" : "ไม่มี";
      const cardioDetailsVal =
        surveyNotes.medical_diagnosis_details || r.respiratory_disease || "-";

      const fullName = `${r.title || ""} ${r.first_name || ""} ${r.last_name || ""}`.trim();
      const statusText =
        r.status === "approved"
          ? "อนุมัติแล้ว"
          : r.status === "completed"
            ? "เสร็จสิ้น"
            : r.status === "pending"
              ? "รอพิจารณา"
              : r.status === "rejected"
                ? "ปฏิเสธ"
                : r.status || "-";

      const sessionStatusText =
        latestSession.status === "completed"
          ? "เสร็จสิ้น"
          : latestSession.status === "in_progress"
            ? "กำลังทดลอง"
            : latestSession.status === "scheduled"
              ? "จองเวลาแล้ว"
              : "-";

      const genderText = r.gender === "male" ? "ชาย" : r.gender === "female" ? "หญิง" : "-";
      const birthDateText = r.birth_date ? new Date(r.birth_date).toLocaleDateString("th-TH") : "-";

      const smokingText =
        r.smoking === "never" ||
        surveyNotes.smoking_status === "never" ||
        surveyNotes.smoking_status === "never_smoked"
          ? "ไม่สูบ"
          : r.smoking === "former" ||
              surveyNotes.smoking_status === "former" ||
              surveyNotes.smoking_status === "former_smoked"
            ? "เคยสูบ"
            : r.smoking === "current" ||
                surveyNotes.smoking_status === "current" ||
                surveyNotes.smoking_status === "current_smoked"
              ? "สูบประจำ"
              : r.smoking || surveyNotes.smoking_status || "-";

      const antihistamineText =
        r.antihistamine_use === "never"
          ? "ไม่เคยใช้"
          : r.antihistamine_use === "as_needed"
            ? "ใช้เฉพาะตอนมีอาการ"
            : r.antihistamine_use === "daily"
              ? "ใช้ทุกวัน"
              : r.antihistamine_use || "-";

      const bankInfoText = r.bank_name
        ? `${r.bank_name} ${r.bank_account_number || ""} (${r.bank_account_name || ""})`
        : "-";

      return [
        r.subject_code || "-",
        r.subject_type === "internal"
          ? "ภายใน"
          : r.subject_type === "external"
            ? "ภายนอก"
            : r.subject_type === "reserve"
              ? "สำรอง"
              : "-",
        fullName,
        statusText,
        sessionStatusText,
        r.current_address ? "ทำฟอร์มแล้ว" : "-",
        sessionDate,
        sessionTime,
        genderText,
        r.age || "-",
        r.weight_kg || "-",
        latestVital.weight_kg || "-",
        r.height_cm || "-",
        r.bmi ? Number(r.bmi).toFixed(1) : "-",
        birthDateText,
        bmiCat.label || "-",
        r.bmi_notes || "-",
        !r.respiratory_disease || r.respiratory_disease === "none"
          ? "ไม่มี"
          : r.respiratory_disease,
        r.has_allergy ? "มี" : "ไม่มี",
        r.allergy_diagnosed || "-",
        hasCardioVal,
        cardioDetailsVal,
        r.current_address || "-",
        r.hometown_address || "-",
        surveyNotes.hometown_match === "yes"
          ? "ใช่"
          : surveyNotes.hometown_match === "no"
            ? "ไม่ใช่"
            : "-",
        r.residence_duration || "-",
        r.window_frequency || "-",
        surveyNotes.ac_frequency || "-",
        surveyNotes.air_purifier_use || "-",
        surveyNotes.air_purifier_hours ? `${surveyNotes.air_purifier_hours} ชม./วัน` : "-",
        surveyNotes.filter_change_frequency || "-",
        smokingText,
        surveyNotes.smoking_duration || "-",
        surveyNotes.family_smoking || "-",
        pollutionSymptomsStr,
        r.symptom_frequency === "none"
          ? "ไม่มี"
          : r.symptom_frequency === "rare"
            ? "นาน ๆ ครั้ง"
            : r.symptom_frequency === "weekly"
              ? "สัปดาห์ละครั้ง"
              : r.symptom_frequency === "daily"
                ? "เกือบทุกวัน"
                : r.symptom_frequency || "-",
        r.life_impact || "-",
        antihistamineText,
        "ยอมรับ",
        r.phone || "-",
        r.contact_channel || "-",
        bankInfoText,
      ].map(escapeCSV);
    });

    downloadCSV(headers, dataRows, "1_ข้อมูลอาสาสมัคร");
  };

  const handleExportSignalData = () => {
    const approvedRows = (rows ?? []).filter(
      (r: any) => r.status === "approved" || r.status === "completed",
    );

    const headers = [
      "รหัสผู้เข้าร่วม (Subject ID)",
      "ประเภทซับเจค (ซับใน ซับนอก)",
      "ชื่อ-นามสกุล",
      "เพศ",
      "อายุ (ปี)",
      "ส่วนสูง (เซนติเมตร)",
      "น้ำหนัก (กิโลกรัม)",
      "BMI",
      "แปลผล BMI",
      "กลุ่มภูมิแพ้",
      "วันและเวลาที่เข้ารับการทดลอง",

      "6. คุณมี โรคประจำตัวที่แพทย์เคยวินิจฉัยหรือไม่ (เช่น ภูมิแพ้ หอบหืด ความดันโลหิตสูง ฯลฯ)",
      "รายละเอียดโรคประจำตัวและรายละเอียดเพิ่มเติม",
      "1. เมื่อคืนนี้ (คืนก่อนการทดลอง) ท่านนอนหลับพักผ่อนนานเท่าใด?",
      "2. ในวันนี้ ท่านมีไข้ เป็นหวัด หรือรู้สึกไม่สบายตัว (เช่น ปวดหัว ปวดท้อง) หรือไม่?",
      "3. (สำหรับผู้เข้าร่วมเพศหญิง) ขณะนี้ท่านอยู่ในช่วงมีประจำเดือนหรือไม่?",
      "4.1 เครื่องดื่มคาเฟอีน (ชา กาแฟ น้ำอัดลม เครื่องดื่มชูกำลัง)",
      "4.2 เครื่องดื่มแอลกอฮอล์",
      "4.3 สูบบุหรี่ (รวมถึงบุหรี่ไฟฟ้า)",
      "4.4 ยาทุกชนิด (เช่น ยาแก้แพ้ หรือ ยาแก้ปวด)",
      "รายละเอียดชื่อยา/ประเภทประวัติการรักษา",
      "อาการอื่นๆ เพิ่มเติมก่อนเข้าร่วม (เช่น นอนไม่หลับสะสม)",
      "1. ในช่วง 1 เดือนที่ผ่านมา คุณมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1 ข้อ)",
      "2. โดยเฉลี่ยแล้ว อาการดังกล่าวที่คุณเป็นนั้น มีระยะเวลารวมกันนานเท่าใดใน 1 วัน",
      "1. ในช่วง 12 เดือนที่ผ่านมา คุณเคยมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1 ข้อ)",

      "รอบที่ 1: เวลาเริ่มต้น",
      "รอบที่ 1: เวลาสิ้นสุด",
      "รอบที่ 1: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 1)",
      "รอบที่ 1: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)",
      "รอบที่ 1: รู้สึกอื่น ๆ ใน Section 1",
      "รอบที่ 2: เวลาเริ่มต้น",
      "รอบที่ 2: เวลาสิ้นสุด",
      "รอบที่ 2: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 2)",
      "รอบที่ 2: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)",
      "รอบที่ 2: รู้สึกอื่น ๆ ใน Section 2",
      "รอบที่ 3: เวลาเริ่มต้น",
      "รอบที่ 3: เวลาสิ้นสุด",
      "รอบที่ 3: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 3)",
      "รอบที่ 3: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)",
      "รอบที่ 3: รู้สึกอื่น ๆ ใน Section 3",
      "รอบที่ 4: เวลาเริ่มต้น",
      "รอบที่ 4: เวลาสิ้นสุด",
      "รอบที่ 4: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 4)",
      "รอบที่ 4: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)",
      "รอบที่ 4: รู้สึกอื่น ๆ ใน Section 4",
    ];

    const dataRows = approvedRows.map((subject: any) => {
      const labs = subject.lab_sessions || [];
      const sortedLabs = [...labs].sort(
        (a: any, b: any) =>
          (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
            ? 0
            : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
          (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
            ? 0
            : new Date(a.scheduled_at || a.created_at || 0).getTime()),
      );
      const ls = sortedLabs[0] || {};

      const pc = (() => {
        if (!ls.pre_check) return {};
        try {
          return typeof ls.pre_check === "string" ? JSON.parse(ls.pre_check) : ls.pre_check;
        } catch (err) {
          return {};
        }
      })();

      const subNotes = (() => {
        if (!subject.notes) return {};
        try {
          return typeof subject.notes === "string" ? JSON.parse(subject.notes) : subject.notes;
        } catch (e) {
          return {};
        }
      })();

      const parseSection = (sec: any) => {
        if (!sec) return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
        try {
          const parsed = typeof sec === "string" ? JSON.parse(sec) : sec;
          const comfortVal =
            parsed.comfort_rating !== undefined
              ? parsed.comfort_rating
              : parsed.comfort !== undefined
                ? parsed.comfort
                : "-";
          const syms = parsed.symptoms || [];
          return {
            start: formatTime(parsed.start_time),
            end: formatTime(parsed.end_time),
            comfort: comfortVal !== "-" ? String(comfortVal) : "-",
            symptoms: Array.isArray(syms) ? syms.join(", ") : syms || "-",
            other: parsed.other_symptoms || "-",
          };
        } catch (err) {
          return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
        }
      };

      const s1 = parseSection(ls.section1);
      const s2 = parseSection(ls.section2);
      const s3 = parseSection(ls.section3);
      const s4 = parseSection(ls.section4);

      const bmiVal = subject.bmi;
      const schedDate = ls.scheduled_at ? new Date(ls.scheduled_at) : null;
      let trialDateStr = "-";
      let trialTimeStr = "-";

      if (schedDate) {
        trialDateStr = schedDate.toLocaleDateString("th-TH", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        trialTimeStr =
          schedDate.toLocaleTimeString("th-TH", {
            hour: "2-digit",
            minute: "2-digit",
          }) + " น.";
      }

      return [
        subject.subject_code || "-",
        subject.subject_type === "internal"
          ? "ภายใน"
          : subject.subject_type === "external"
            ? "ภายนอก"
            : "-",
        `${subject.first_name || ""} ${subject.last_name || ""}`.trim(),
        subject.gender === "male" ? "ชาย" : subject.gender === "female" ? "หญิง" : "-",
        subject.age || "-",
        subject.height_cm || "-",
        subject.weight_kg || "-",
        bmiVal ? Number(bmiVal).toFixed(1) : "-",
        getBmiCategory(subject.bmi).label || "-",
        subject.allergy_group === "allergic" ? "กลุ่มภูมิแพ้" : "กลุ่มควบคุม",
        schedDate ? `${trialDateStr} เวลา ${trialTimeStr}` : "-",

        subNotes.has_chronic_disease === "yes" ? "มี" : "ไม่มี",
        subNotes.chronic_disease_details || "-",
        pc.sleep_duration === "less_6h"
          ? "น้อยกว่า 6 ชม."
          : pc.sleep_duration === "6_8h"
            ? "6 - 8 ชม."
            : pc.sleep_duration === "more_8h"
              ? "มากกว่า 8 ชม."
              : "-",
        pc.sick_today === "yes" ? "ไม่สบาย" : "ปกติ",
        pc.period_today === "yes" ? "มีประจำเดือน" : "ไม่มี",
        pc.caffeine_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
        pc.alcohol_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
        pc.smoking_use === "yes" ? "สูบ" : "ไม่ได้สูบ",
        pc.meds_use === "yes" ? "ทาน" : "ไม่ได้ทาน",
        pc.meds_details || "-",
        pc.other_issues || "-",
        parseAllergySymptoms(pc.allergy_symptoms),
        pc.allergy_duration === "less_1h"
          ? "น้อยกว่า 1 ชม./วัน"
          : pc.allergy_duration === "more_1h"
            ? "1 ชม. หรือมากกว่า/วัน"
            : "-",
        parseAsthmaSymptoms(pc.asthma_symptoms),

        s1.start,
        s1.end,
        s1.comfort,
        s1.symptoms,
        s1.other,
        s2.start,
        s2.end,
        s2.comfort,
        s2.symptoms,
        s2.other,
        s3.start,
        s3.end,
        s3.comfort,
        s3.symptoms,
        s3.other,
        s4.start,
        s4.end,
        s4.comfort,
        s4.symptoms,
        s4.other,
      ].map(escapeCSV);
    });

    downloadCSV(headers, dataRows, "2_ข้อมูลการเก็บสัญญาณ");
  };

  const handleExportBodyComposition = () => {
    const approvedRows = (rows ?? []).filter(
      (r: any) => r.status === "approved" || r.status === "completed",
    );

    const headers = [
      "รหัสผู้เข้าร่วม",
      "ประเภทซับเจค (ซับใน ซับนอก)",
      "ชื่อ-นามสกุล",
      "เพศ",
      "อายุ (ปี)",
      "BMI",
      "แปลผล BMI",
      "อายุร่างกาย",
      "เปอร์เซ็นต์ไขมันในร่างกาย (BF%)",
      "ไขมันในร่างกาย (KG)",
      "เปอร์เซ็นต์มวลกล้ามเนื้อ",
      "มวลกล้ามเนื้อ (KG)",
      "มวลร่างกายโดยไม่รวมไขมัน (KG)",
      "มวลกระดูก (KG)",
      "อัตราการเผาพลาญขั้นต่ำในแต่ละวัน (BMR)",
      "น้ำในร่างกาย (%)",
      "โปรตีน",
      "กล้ามเนื้อลาย (KG)",
      "ดัชนีไขมันในช่องท้อง (VFI)",
      "หมายเหตุ",
    ];

    const dataRows = approvedRows.map((r: any) => {
      const sortedVitals = [...(r.vitals || [])].sort(
        (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
      );
      const latestVital = sortedVitals[0] || {};
      const fullName = `${r.first_name || ""} ${r.last_name || ""}`.trim();
      const bmiCat = getBmiCategory(r.bmi);

      return [
        r.subject_code || "-",
        r.subject_type === "internal"
          ? "ภายใน"
          : r.subject_type === "external"
            ? "ภายนอก"
            : r.subject_type === "reserve"
              ? "สำรอง"
              : "-",
        fullName,
        r.gender === "male" ? "ชาย" : r.gender === "female" ? "หญิง" : "-",
        r.age || "-",
        r.bmi ? Number(r.bmi).toFixed(1) : "-",
        bmiCat.label || "-",
        latestVital.body_age || "-",
        latestVital.body_fat_pct || "-",
        latestVital.body_fat_kg || "-",
        latestVital.muscle_pct || "-",
        latestVital.muscle_kg || "-",
        latestVital.fat_free_mass_kg || "-",
        latestVital.bone_mass_kg || "-",
        latestVital.bmr || "-",
        latestVital.body_water_pct || "-",
        latestVital.protein || "-",
        latestVital.skeletal_muscle_kg || "-",
        latestVital.visceral_fat_index || "-",
        latestVital.body_comp_notes || "-",
      ].map(escapeCSV);
    });

    downloadCSV(headers, dataRows, "3_องค์ประกอบร่างกาย");
  };

  const handleExportPostTrialEvaluation = () => {
    const approvedRows = (rows ?? []).filter(
      (r: any) => r.status === "approved" || r.status === "completed",
    );

    const headers = [
      "รหัสผู้เข้าร่วม",
      "ชื่อ-นามสกุล",
      "ประเภทอาสาสมัคร",
      "วันที่เข้าร่วมการทดลอง",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความสะดวกสบายในการเข้าร่วมการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความเข้าใจในขั้นตอนการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความเหมาะสมของระยะเวลาในการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความรู้สึกปลอดภัยตลอดการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความพึงพอใจโดยรวมต่อการทดลอง]",
      "ท่านมีข้อคิดเห็นหรือคำแนะนำเพิ่มเติมสำหรับทีมวิจัยหรือไม่ อย่างไร",
      "บันทึกความคิดเห็นเพิ่มเติมของนักวิจัย",
    ];

    const dataRows = approvedRows.map((subject: any) => {
      const labs = subject.lab_sessions || [];
      const sortedLabs = [...labs].sort(
        (a: any, b: any) =>
          (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
            ? 0
            : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
          (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
            ? 0
            : new Date(a.scheduled_at || a.created_at || 0).getTime()),
      );
      const ls = sortedLabs[0] || {};

      let trialDateStr = "-";
      if (ls.scheduled_at) {
        trialDateStr = new Date(ls.scheduled_at).toLocaleDateString("th-TH", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }

      const pe = (() => {
        if (!ls.post_eval) return {};
        try {
          return typeof ls.post_eval === "string" ? JSON.parse(ls.post_eval) : ls.post_eval;
        } catch (e) {
          return {};
        }
      })();

      return [
        subject.subject_code || "-",
        `${subject.first_name || ""} ${subject.last_name || ""}`.trim(),
        subject.subject_type === "internal"
          ? "ภายใน"
          : subject.subject_type === "external"
            ? "ภายนอก"
            : "-",
        trialDateStr,
        pe.convenience !== undefined ? pe.convenience : "-",
        pe.understanding !== undefined ? pe.understanding : "-",
        pe.duration_appropriateness !== undefined ? pe.duration_appropriateness : "-",
        pe.safety_feeling !== undefined ? pe.safety_feeling : "-",
        pe.overall_satisfaction !== undefined ? pe.overall_satisfaction : "-",
        pe.suggestions || "-",
        ls.notes || "-",
      ].map(escapeCSV);
    });

    downloadCSV(headers, dataRows, "4_แบบประเมินหลังการทดลอง");
  };

  const handleExportAllCSVs = async () => {
    handleExportSubjects();
    await new Promise((resolve) => setTimeout(resolve, 300));
    handleExportSignalData();
    await new Promise((resolve) => setTimeout(resolve, 300));
    handleExportBodyComposition();
    await new Promise((resolve) => setTimeout(resolve, 300));
    handleExportPostTrialEvaluation();
  };

  const handleSyncGoogleSheet = async (customUrl?: string, quiet: boolean = false) => {
    const targetUrl = customUrl !== undefined ? customUrl : googleSheetUrl;
    if (!targetUrl.trim()) {
      if (!quiet) {
        toast.error("กรุณาระบุ Google Sheets Web App URL");
        setGoogleSheetOpen(true);
      }
      return;
    }

    if (!quiet) setSyncingSheet(true);
    try {
      // Fetch fresh subjects list directly from database to avoid stale or filtered state
      const { data: dbRows, error: dbError } = await supabase
        .from("subjects")
        .select("*, vitals(*), lab_sessions(*)")
        .order("created_at", { ascending: false });

      if (dbError) throw dbError;

      // Filter out subjects that are NOT approved/completed (ignore pending or rejected)
      const approvedRows = (dbRows ?? []).filter(
        (r: any) => r.status === "approved" || r.status === "completed",
      );

      const subjectsPayload = approvedRows.map((r: any) => {
        const bmiCat = getBmiCategory(r.bmi);
        const sortedVitals = [...(r.vitals || [])].sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
        );
        const latestVital = sortedVitals[0] || {};

        const sortedSessions = [...(r.lab_sessions || [])].sort(
          (a: any, b: any) =>
            (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
              ? 0
              : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
            (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
              ? 0
              : new Date(a.scheduled_at || a.created_at || 0).getTime()),
        );
        const latestSession = sortedSessions[0] || {};
        let sessionDate = "-";
        let sessionTime = "-";
        if (latestSession.scheduled_at) {
          const sDate = new Date(latestSession.scheduled_at);
          sessionDate = sDate.toLocaleDateString("th-TH");
          sessionTime =
            sDate.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น.";
        }

        const surveyNotes = (() => {
          if (!r.notes) return {};
          try {
            return typeof r.notes === "string" ? JSON.parse(r.notes) : r.notes;
          } catch (e) {
            return {};
          }
        })();

        // Format pollution symptoms
        let pollutionSymptomsStr = "-";
        if (surveyNotes.pollution_symptoms) {
          pollutionSymptomsStr = Array.isArray(surveyNotes.pollution_symptoms)
            ? surveyNotes.pollution_symptoms.join(", ")
            : String(surveyNotes.pollution_symptoms);
        }

        const hasCardioVal =
          surveyNotes.medical_diagnosis_respiratory || r.respiratory_disease ? "มี" : "ไม่มี";
        const cardioDetailsVal =
          surveyNotes.medical_diagnosis_details || r.respiratory_disease || "-";

        return {
          id: r.id,
          subject_code: r.subject_code || "-",
          created_at: r.created_at ? new Date(r.created_at).toLocaleString("th-TH") : "-",
          name: `${r.title || ""} ${r.first_name || ""} ${r.last_name || ""}`.trim(),
          status:
            r.status === "approved"
              ? "อนุมัติแล้ว"
              : r.status === "completed"
                ? "เสร็จสิ้น"
                : r.status === "pending"
                  ? "รอพิจารณา"
                  : r.status === "rejected"
                    ? "ปฏิเสธ"
                    : r.status || "-",
          session_status:
            latestSession.status === "completed"
              ? "เสร็จสิ้น"
              : latestSession.status === "in_progress"
                ? "กำลังทดลอง"
                : latestSession.status === "scheduled"
                  ? "จองเวลาแล้ว"
                  : "-",
          form_status: r.current_address ? "ทำฟอร์มแล้ว" : "-",
          session_date: sessionDate,
          session_time: sessionTime,
          consent: "ยอมรับ",
          prefix: r.title || "-",
          gender: r.gender === "male" ? "ชาย" : r.gender === "female" ? "หญิง" : "-",
          age: r.age || "-",
          weight_kg: r.weight_kg || "-",
          lab_weight: latestVital.weight_kg || "-",
          height_cm: r.height_cm || "-",
          bmi: r.bmi ? Number(r.bmi).toFixed(1) : "-",
          birth_date: r.birth_date ? new Date(r.birth_date).toLocaleDateString("th-TH") : "-",
          bmi_category: bmiCat.label || "-",
          bmi_notes: r.bmi_notes || "-",
          asthma:
            !r.respiratory_disease || r.respiratory_disease === "none"
              ? "ไม่มี"
              : r.respiratory_disease,
          has_allergy: r.has_allergy ? "มี" : "ไม่มี",
          allergy_source: r.allergy_diagnosed || "-",
          subject_type:
            r.subject_type === "internal"
              ? "ภายใน"
              : r.subject_type === "external"
                ? "ภายนอก"
                : r.subject_type === "reserve"
                  ? "สำรอง"
                  : "-",
          has_cardio_disease: hasCardioVal,
          cardio_disease_name: cardioDetailsVal,
          // Environmental survey fields
          current_address: r.current_address || "-",
          hometown_address: r.hometown_address || "-",
          hometown_match:
            surveyNotes.hometown_match === "yes"
              ? "ใช่"
              : surveyNotes.hometown_match === "no"
                ? "ไม่ใช่"
                : "-",
          residence_duration: r.residence_duration || "-",
          window_frequency: r.window_frequency || "-",
          ac_frequency: surveyNotes.ac_frequency || "-",
          air_purifier_use: surveyNotes.air_purifier_use || "-",
          air_purifier_hours: surveyNotes.air_purifier_hours
            ? `${surveyNotes.air_purifier_hours} ชม./วัน`
            : "-",
          filter_change_frequency: surveyNotes.filter_change_frequency || "-",
          smoking_status:
            r.smoking === "never" ||
            surveyNotes.smoking_status === "never" ||
            surveyNotes.smoking_status === "never_smoked"
              ? "ไม่สูบ"
              : r.smoking === "former" ||
                  surveyNotes.smoking_status === "former" ||
                  surveyNotes.smoking_status === "former_smoked"
                ? "เคยสูบ"
                : r.smoking === "current" ||
                    surveyNotes.smoking_status === "current" ||
                    surveyNotes.smoking_status === "current_smoked"
                  ? "สูบประจำ"
                  : r.smoking || surveyNotes.smoking_status || "-",
          smoking_duration: surveyNotes.smoking_duration || "-",
          family_smoking: surveyNotes.family_smoking || "-",
          pollution_symptoms: pollutionSymptomsStr,
          symptom_frequency:
            r.symptom_frequency === "none"
              ? "ไม่มี"
              : r.symptom_frequency === "rare"
                ? "นาน ๆ ครั้ง"
                : r.symptom_frequency === "weekly"
                  ? "สัปดาห์ละครั้ง"
                  : r.symptom_frequency === "daily"
                    ? "เกือบทุกวัน"
                    : r.symptom_frequency || "-",
          life_impact: r.life_impact || "-",
          antihistamine_use:
            r.antihistamine_use === "never"
              ? "ไม่เคยใช้"
              : r.antihistamine_use === "as_needed"
                ? "ใช้เฉพาะตอนมีอาการ"
                : r.antihistamine_use === "daily"
                  ? "ใช้ทุกวัน"
                  : r.antihistamine_use || "-",
          // Body compositions
          body_age: latestVital.body_age || "-",
          body_fat_pct: latestVital.body_fat_pct || "-",
          body_fat_kg: latestVital.body_fat_kg || "-",
          muscle_pct: latestVital.muscle_pct || "-",
          muscle_kg: latestVital.muscle_kg || "-",
          fat_free_mass_kg: latestVital.fat_free_mass_kg || "-",
          bone_mass_kg: latestVital.bone_mass_kg || "-",
          bmr: latestVital.bmr || "-",
          body_water_pct: latestVital.body_water_pct || "-",
          protein: latestVital.protein || "-",
          skeletal_muscle_kg: latestVital.skeletal_muscle_kg || "-",
          visceral_fat_index: latestVital.visceral_fat_index || "-",
          body_comp_notes: latestVital.body_comp_notes || "-",
          phone: r.phone || "-",
          contact_channel: r.contact_channel || "-",
          bank_info: (() => {
            const parts = [];
            if (r.bank_name) parts.push(r.bank_name);
            if (r.bank_account_number) parts.push(`เลขบัญชี: ${r.bank_account_number}`);
            if (r.bank_account_name) parts.push(`ชื่อบัญชี: ${r.bank_account_name}`);
            if (r.promptpay_number) parts.push(`พร้อมเพย์: ${r.promptpay_number}`);
            return parts.length > 0 ? parts.join(" | ") : "-";
          })(),
        };
      });

      // Construct a list of subjects paired with their latest experimental lab session records
      const sessionsPayload = approvedRows.map((subject: any) => {
        const labs = subject.lab_sessions || [];
        const sortedLabs = [...labs].sort(
          (a: any, b: any) =>
            (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
              ? 0
              : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
            (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
              ? 0
              : new Date(a.scheduled_at || a.created_at || 0).getTime()),
        );
        const ls = sortedLabs[0] || {};

        const pc = (() => {
          if (!ls.pre_check) return {};
          try {
            return typeof ls.pre_check === "string" ? JSON.parse(ls.pre_check) : ls.pre_check;
          } catch (err) {
            return {};
          }
        })();

        const pe = (() => {
          if (!ls.post_eval) return {};
          try {
            return typeof ls.post_eval === "string" ? JSON.parse(ls.post_eval) : ls.post_eval;
          } catch (err) {
            return {};
          }
        })();

        const subNotes = (() => {
          if (!subject.notes) return {};
          try {
            return typeof subject.notes === "string" ? JSON.parse(subject.notes) : subject.notes;
          } catch (e) {
            return {};
          }
        })();

        const parseSection = (sec: any) => {
          if (!sec) return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
          try {
            const parsed = typeof sec === "string" ? JSON.parse(sec) : sec;
            const comfortVal =
              parsed.comfort_rating !== undefined
                ? parsed.comfort_rating
                : parsed.comfort !== undefined
                  ? parsed.comfort
                  : "-";
            return {
              start: formatTime(parsed.start_time),
              end: formatTime(parsed.end_time),
              comfort: comfortVal !== "-" ? String(comfortVal) : "-",
              symptoms:
                Array.isArray(parsed.symptoms) && parsed.symptoms.length > 0
                  ? parsed.symptoms.join(", ")
                  : "-",
              other: parsed.other_symptoms || "-",
            };
          } catch (err) {
            return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
          }
        };

        const s1 = parseSection(ls.section1);
        const s2 = parseSection(ls.section2);
        const s3 = parseSection(ls.section3);
        const s4 = parseSection(ls.section4);

        const bmiVal = subject.bmi;
        const schedDate = ls.scheduled_at ? new Date(ls.scheduled_at) : null;
        let trialDateStr = "-";
        let trialTimeStr = "-";

        if (schedDate) {
          trialDateStr = schedDate.toLocaleDateString("th-TH", {
            day: "numeric",
            month: "short",
            year: "numeric",
          });
          const h = schedDate.getHours();
          const periodStr = h < 12 ? " (เช้า)" : " (บ่าย)";
          trialTimeStr =
            schedDate.toLocaleTimeString("th-TH", {
              hour: "2-digit",
              minute: "2-digit",
            }) +
            " น." +
            periodStr;
        }

        return {
          // Columns 1-10: General information & Trial scheduling
          subject_code: subject.subject_code || "-",
          subject_type: subject.subject_type || "-",
          name: `${subject.first_name} ${subject.last_name}`,
          gender: subject.gender === "male" ? "ชาย" : subject.gender === "female" ? "หญิง" : "-",
          age: subject.age || "-",
          height_cm: subject.height_cm || "-",
          weight_kg: subject.weight_kg || "-",
          bmi: bmiVal ? Number(bmiVal).toFixed(1) : "-",
          bmi_category: getBmiCategory(subject.bmi).label || "-",
          allergy_group: subject.allergy_group === "allergic" ? "กลุ่มภูมิแพ้" : "กลุ่มควบคุม",
          trial_datetime: schedDate ? `${trialDateStr} เวลา ${trialTimeStr}` : "-",

          // Columns 11-24: Pre-check Health & Allergy Screening (Step 3)
          has_chronic_disease: subNotes.has_chronic_disease === "yes" ? "มี" : "ไม่มี",
          chronic_disease_details: subNotes.chronic_disease_details || "-",
          sleep_duration:
            pc.sleep_duration === "less_6h"
              ? "น้อยกว่า 6 ชม."
              : pc.sleep_duration === "6_8h"
                ? "6 - 8 ชม."
                : pc.sleep_duration === "more_8h"
                  ? "มากกว่า 8 ชม."
                  : "-",
          sick_today: pc.sick_today === "yes" ? "ไม่สบาย" : "ปกติ",
          period_today: pc.period_today === "yes" ? "มีประจำเดือน" : "ไม่มี",
          caffeine_use: pc.caffeine_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
          alcohol_use: pc.alcohol_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
          smoking_use: pc.smoking_use === "yes" ? "สูบ" : "ไม่ได้สูบ",
          meds_use: pc.meds_use === "yes" ? "ทาน" : "ไม่ได้ทาน",
          meds_details: pc.meds_details || "-",
          other_issues: pc.other_issues || "-",
          allergy_symptoms: parseAllergySymptoms(pc.allergy_symptoms),
          allergy_duration:
            pc.allergy_duration === "less_1h"
              ? "น้อยกว่า 1 ชม./วัน"
              : pc.allergy_duration === "more_1h"
                ? "1 ชม. หรือมากกว่า/วัน"
                : "-",
          asthma_symptoms: parseAsthmaSymptoms(pc.asthma_symptoms),

          // Columns 25-44: Rest evaluations 4 rounds (Step 4)
          sec1_start: s1.start,
          sec1_end: s1.end,
          sec1_comfort: s1.comfort,
          sec1_symptoms: s1.symptoms,
          sec1_other: s1.other,

          sec2_start: s2.start,
          sec2_end: s2.end,
          sec2_comfort: s2.comfort,
          sec2_symptoms: s2.symptoms,
          sec2_other: s2.other,

          sec3_start: s3.start,
          sec3_end: s3.end,
          sec3_comfort: s3.comfort,
          sec3_symptoms: s3.symptoms,
          sec3_other: s3.other,

          sec4_start: s4.start,
          sec4_end: s4.end,
          sec4_comfort: s4.comfort,
          sec4_symptoms: s4.symptoms,
          sec4_other: s4.other,

          post_trial_date: pe.trial_date || "-",
          post_convenience: pe.convenience !== undefined ? pe.convenience : "-",
          post_understanding: pe.understanding !== undefined ? pe.understanding : "-",
          post_duration_appropriateness:
            pe.duration_appropriateness !== undefined ? pe.duration_appropriateness : "-",
          post_safety_feeling: pe.safety_feeling !== undefined ? pe.safety_feeling : "-",
          post_overall_satisfaction:
            pe.overall_satisfaction !== undefined ? pe.overall_satisfaction : "-",
          post_suggestions: pe.suggestions || "-",
          notes: ls.notes || "-",
        };
      });

      // Gather appointments (scheduled, in_progress, and completed lab sessions)
      const appointmentsPayload = (dbRows ?? []).flatMap((subj: any) => {
        const labs = subj.lab_sessions || [];
        return labs
          .filter(
            (ls: any) =>
              ls.status === "scheduled" || ls.status === "in_progress" || ls.status === "completed",
          )
          .map((ls: any) => ({
            id: ls.id,
            subject_id: subj.id,
            subject_code: subj.subject_code || "-",
            name: `${subj.first_name || ""} ${subj.last_name || ""}`.trim(),
            scheduled_at: ls.scheduled_at,
            status: ls.status,
            pre_check: ls.pre_check,
          }));
      });

      const bodyCompositionPayload = approvedRows.map((r: any) => {
        const sortedVitals = [...(r.vitals || [])].sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
        );
        const latestVital = sortedVitals[0] || {};
        return {
          subject_code: r.subject_code || "-",
          subject_type:
            r.subject_type === "internal"
              ? "ภายใน"
              : r.subject_type === "external"
                ? "ภายนอก"
                : r.subject_type === "reserve"
                  ? "สำรอง"
                  : "-",
          name: `${r.first_name || ""} ${r.last_name || ""}`.trim(),
          gender: r.gender === "male" ? "ชาย" : r.gender === "female" ? "หญิง" : "-",
          age: r.age || "-",
          bmi: r.bmi ? Number(r.bmi).toFixed(1) : "-",
          bmi_category: getBmiCategory(r.bmi).label || "-",
          body_age: latestVital.body_age || "-",
          body_fat_pct: latestVital.body_fat_pct || "-",
          body_fat_kg: latestVital.body_fat_kg || "-",
          muscle_pct: latestVital.muscle_pct || "-",
          muscle_kg: latestVital.muscle_kg || "-",
          fat_free_mass_kg: latestVital.fat_free_mass_kg || "-",
          bone_mass_kg: latestVital.bone_mass_kg || "-",
          bmr: latestVital.bmr || "-",
          body_water_pct: latestVital.body_water_pct || "-",
          protein: latestVital.protein || "-",
          skeletal_muscle_kg: latestVital.skeletal_muscle_kg || "-",
          visceral_fat_index: latestVital.visceral_fat_index || "-",
          body_comp_notes: latestVital.body_comp_notes || "-",
        };
      });

      const postTrialPayload = approvedRows.map((subject: any) => {
        const labs = subject.lab_sessions || [];
        const sortedLabs = [...labs].sort(
          (a: any, b: any) =>
            (isNaN(new Date(b.scheduled_at || b.created_at || 0).getTime())
              ? 0
              : new Date(b.scheduled_at || b.created_at || 0).getTime()) -
            (isNaN(new Date(a.scheduled_at || a.created_at || 0).getTime())
              ? 0
              : new Date(a.scheduled_at || a.created_at || 0).getTime()),
        );
        const ls = sortedLabs[0] || {};
        let trialDateStr = "-";
        if (ls.scheduled_at) {
          trialDateStr = new Date(ls.scheduled_at).toLocaleDateString("th-TH", {
            day: "numeric",
            month: "short",
            year: "numeric",
          });
        }
        const pe = (() => {
          if (!ls.post_eval) return {};
          try {
            return typeof ls.post_eval === "string" ? JSON.parse(ls.post_eval) : ls.post_eval;
          } catch (e) {
            return {};
          }
        })();
        return {
          subject_code: subject.subject_code || "-",
          name: `${subject.first_name || ""} ${subject.last_name || ""}`.trim(),
          subject_type:
            subject.subject_type === "internal"
              ? "ภายใน"
              : subject.subject_type === "external"
                ? "ภายนอก"
                : subject.subject_type === "reserve"
                  ? "สำรอง"
                  : "-",
          trial_date: trialDateStr,
          convenience: pe.convenience !== undefined ? pe.convenience : "-",
          understanding: pe.understanding !== undefined ? pe.understanding : "-",
          duration_appropriateness:
            pe.duration_appropriateness !== undefined ? pe.duration_appropriateness : "-",
          safety_feeling: pe.safety_feeling !== undefined ? pe.safety_feeling : "-",
          overall_satisfaction:
            pe.overall_satisfaction !== undefined ? pe.overall_satisfaction : "-",
          suggestions: pe.suggestions || "-",
          notes: ls.notes || "-",
        };
      });

      await fetch(targetUrl, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subjects: subjectsPayload,
          sessions: sessionsPayload,
          appointments: appointmentsPayload,
          body_composition: bodyCompositionPayload,
          post_trial: postTrialPayload,
        }),
      });

      localStorage.setItem("srm_google_sheet_url", targetUrl);
      setGoogleSheetUrl(targetUrl);
      if (!quiet) {
        toast.success("ซิงค์ข้อมูลกับ Google Sheets สำเร็จ!");
        setGoogleSheetOpen(false);
      }
    } catch (e: any) {
      console.error(e);
      if (!quiet) {
        toast.error("การซิงค์ล้มเหลว: " + e.message);
      }
    } finally {
      if (!quiet) setSyncingSheet(false);
    }
  };

  const addSubject = useMutation({
    mutationFn: async () => {
      const w = Number(weightKg);
      const h = Number(heightCm);

      const { error } = await supabase.from("subjects").insert({
        title: title || null,
        first_name: firstName,
        last_name: lastName,
        nickname: nickname || null,
        gender,
        age: Number(age),
        weight_kg: w,
        height_cm: h,
        phone: phone || null,
        contact_channel: contactChannel || null,
        available_times: availableTimes,
        status: subjectStatus,
        has_allergy: allergyGroup === "allergic",
        allergy_diagnosed: allergyGroup === "allergic" ? allergyDiagnosed || null : null,
        allergy_symptoms: allergyGroup === "allergic" ? allergySymptoms : [],
        symptom_frequency: allergyGroup === "allergic" ? symptomFrequency || null : null,
        life_impact: allergyGroup === "allergic" ? lifeImpact || null : null,
        antihistamine_use: allergyGroup === "allergic" ? antihistamineUse || null : null,
        respiratory_disease: respiratoryDisease || null,
        smoking: smoking || null,
        subject_code: subjectCode.trim() || null,
        subject_type: subjectType,
        bank_name: subjectType === "external" ? bankName || null : null,
        bank_account_number: subjectType === "external" ? bankAccountNumber || null : null,
        bank_account_name: subjectType === "external" ? bankAccountName || null : null,
        promptpay_number: subjectType === "external" ? promptpayNumber || null : null,
        birth_date: birthDate || null,
        bmi_notes: bmiNotes || null,
        current_address: currentAddress || null,
        hometown_address: hometownAddress || null,
        residence_duration: residenceDuration || null,
        window_frequency: windowFrequency || null,
        notes: {
          hometown_match: hometownMatch,
          ac_frequency: acFrequency,
          air_purifier_use: airPurifierUse,
          air_purifier_hours: airPurifierHours,
          medical_diagnosis_respiratory: medicalDiagnosisRespiratory,
          medical_diagnosis_details: medicalDiagnosisDetails,
        },
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("เพิ่มอาสาสมัครเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });
      setSubjectFormOpen(false);
      resetForm();

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSubject = useMutation({
    mutationFn: async (id: string) => {
      const w = Number(weightKg);
      const h = Number(heightCm);

      const { error } = await supabase
        .from("subjects")
        .update({
          title: title || null,
          first_name: firstName,
          last_name: lastName,
          nickname: nickname || null,
          gender,
          age: Number(age),
          weight_kg: w,
          height_cm: h,
          phone: phone || null,
          contact_channel: contactChannel || null,
          available_times: availableTimes,
          status: subjectStatus,
          has_allergy: allergyGroup === "allergic",
          allergy_diagnosed: allergyGroup === "allergic" ? allergyDiagnosed || null : null,
          allergy_symptoms: allergyGroup === "allergic" ? allergySymptoms : [],
          symptom_frequency: allergyGroup === "allergic" ? symptomFrequency || null : null,
          life_impact: allergyGroup === "allergic" ? lifeImpact || null : null,
          antihistamine_use: allergyGroup === "allergic" ? antihistamineUse || null : null,
          respiratory_disease: respiratoryDisease || null,
          smoking: smoking || null,
          subject_code: subjectCode.trim() || null,
          subject_type: subjectType,
          bank_name: subjectType === "external" ? bankName || null : null,
          bank_account_number: subjectType === "external" ? bankAccountNumber || null : null,
          bank_account_name: subjectType === "external" ? bankAccountName || null : null,
          promptpay_number: subjectType === "external" ? promptpayNumber || null : null,
          birth_date: birthDate || null,
          bmi_notes: bmiNotes || null,
          current_address: currentAddress || null,
          hometown_address: hometownAddress || null,
          residence_duration: residenceDuration || null,
          window_frequency: windowFrequency || null,
          notes: {
            hometown_match: hometownMatch,
            ac_frequency: acFrequency,
            air_purifier_use: airPurifierUse,
            air_purifier_hours: airPurifierHours,
            medical_diagnosis_respiratory: medicalDiagnosisRespiratory,
            medical_diagnosis_details: medicalDiagnosisDetails,
          },
        } as never)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("แก้ไขข้อมูลอาสาสมัครเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });
      setEditingSubject(null);
      resetForm();

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveFolderPersonal = useMutation({
    mutationFn: async () => {
      if (!selectedFolderSubject) return;
      const w = Number(weightKg);
      const h = Number(heightCm);
      const { error } = await supabase
        .from("subjects")
        .update({
          title: title || null,
          first_name: firstName,
          last_name: lastName,
          nickname: nickname || null,
          gender,
          age: Number(age),
          weight_kg: w,
          height_cm: h,
          phone: phone || null,
          contact_channel: contactChannel || null,
          available_times: availableTimes,
          subject_code: subjectCode.trim() || null,
          subject_type: subjectType,
          birth_date: birthDate || null,
          bmi_notes: bmiNotes || null,
          current_address: currentAddress || null,
        } as never)
        .eq("id", selectedFolderSubject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตข้อมูลส่วนตัวเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      if (selectedFolderSubject) {
        setSelectedFolderSubject({
          ...selectedFolderSubject,
          title: title || null,
          first_name: firstName,
          last_name: lastName,
          nickname: nickname || null,
          gender,
          age: Number(age),
          weight_kg: Number(weightKg),
          height_cm: Number(heightCm),
          phone: phone || null,
          contact_channel: contactChannel || null,
          available_times: availableTimes,
          subject_code: subjectCode.trim() || null,
          subject_type: subjectType,
          birth_date: birthDate || null,
          bmi_notes: bmiNotes || null,
          current_address: currentAddress || null,
        });
      }
      setFolderPersonalDialogOpen(false);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveFolderBank = useMutation({
    mutationFn: async () => {
      if (!selectedFolderSubject) return;
      const { error } = await supabase
        .from("subjects")
        .update({
          bank_name: bankName || null,
          bank_account_number: bankAccountNumber || null,
          bank_account_name: bankAccountName || null,
          promptpay_number: promptpayNumber || null,
        } as never)
        .eq("id", selectedFolderSubject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตข้อมูลการโอนเงินเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      if (selectedFolderSubject) {
        setSelectedFolderSubject({
          ...selectedFolderSubject,
          bank_name: bankName || null,
          bank_account_number: bankAccountNumber || null,
          bank_account_name: bankAccountName || null,
          promptpay_number: promptpayNumber || null,
        });
      }
      setFolderBankDialogOpen(false);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveFolderHealth = useMutation({
    mutationFn: async () => {
      if (!selectedFolderSubject) return;
      const { error } = await supabase
        .from("subjects")
        .update({
          has_allergy: allergyGroup === "allergic",
          allergy_group: allergyGroup,
          allergy_diagnosed: allergyGroup === "allergic" ? allergyDiagnosed || null : null,
          allergy_symptoms: allergyGroup === "allergic" ? allergySymptoms : [],
          symptom_frequency: allergyGroup === "allergic" ? symptomFrequency || null : null,
          life_impact: allergyGroup === "allergic" ? lifeImpact || null : null,
          antihistamine_use: allergyGroup === "allergic" ? antihistamineUse || null : null,
          respiratory_disease: respiratoryDisease || null,
          smoking: smoking || null,
        } as never)
        .eq("id", selectedFolderSubject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตประวัติสุขภาพเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      if (selectedFolderSubject) {
        setSelectedFolderSubject({
          ...selectedFolderSubject,
          has_allergy: allergyGroup === "allergic",
          allergy_group: allergyGroup,
          allergy_diagnosed: allergyGroup === "allergic" ? allergyDiagnosed || null : null,
          allergy_symptoms: allergyGroup === "allergic" ? allergySymptoms : [],
          symptom_frequency: allergyGroup === "allergic" ? symptomFrequency || null : null,
          life_impact: allergyGroup === "allergic" ? lifeImpact || null : null,
          antihistamine_use: allergyGroup === "allergic" ? antihistamineUse || null : null,
          respiratory_disease: respiratoryDisease || null,
          smoking: smoking || null,
        });
      }
      setFolderHealthDialogOpen(false);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveFolderSurvey = useMutation({
    mutationFn: async () => {
      if (!selectedFolderSubject) return;
      let existingNotes: any = {};
      if (selectedFolderSubject.notes) {
        try {
          existingNotes =
            typeof selectedFolderSubject.notes === "string"
              ? JSON.parse(selectedFolderSubject.notes)
              : selectedFolderSubject.notes;
        } catch (e) {}
      }
      const updatedNotes = {
        ...existingNotes,
        hometown_match: hometownMatch,
        ac_frequency: acFrequency,
        air_purifier_use: airPurifierUse,
        air_purifier_hours: airPurifierHours,
        filter_change_frequency: filterChangeFrequency,
        filter_change_other: filterChangeOther,
        smoking_status: smokingStatus,
        smoking_duration: smokingDuration,
        family_smoking: familySmoking,
        medical_diagnosis_respiratory: medicalDiagnosisRespiratory,
        medical_diagnosis_details: medicalDiagnosisDetails,
      };

      const { error } = await supabase
        .from("subjects")
        .update({
          current_address: currentAddress || null,
          hometown_address: hometownAddress || null,
          residence_duration: residenceDuration || null,
          window_frequency: windowFrequency || null,
          notes: JSON.stringify(updatedNotes),
        } as never)
        .eq("id", selectedFolderSubject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตแบบสำรวจสิ่งแวดล้อมเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      if (selectedFolderSubject) {
        let existingNotes: any = {};
        if (selectedFolderSubject.notes) {
          try {
            existingNotes =
              typeof selectedFolderSubject.notes === "string"
                ? JSON.parse(selectedFolderSubject.notes)
                : selectedFolderSubject.notes;
          } catch (e) {}
        }
        const updatedNotes = {
          ...existingNotes,
          hometown_match: hometownMatch,
          ac_frequency: acFrequency,
          air_purifier_use: airPurifierUse,
          air_purifier_hours: airPurifierHours,
          filter_change_frequency: filterChangeFrequency,
          filter_change_other: filterChangeOther,
          smoking_status: smokingStatus,
          smoking_duration: smokingDuration,
          family_smoking: familySmoking,
          medical_diagnosis_respiratory: medicalDiagnosisRespiratory,
          medical_diagnosis_details: medicalDiagnosisDetails,
        };
        setSelectedFolderSubject({
          ...selectedFolderSubject,
          current_address: currentAddress || null,
          hometown_address: hometownAddress || null,
          residence_duration: residenceDuration || null,
          window_frequency: windowFrequency || null,
          notes: updatedNotes,
        });
      }
      setFolderSurveyDialogOpen(false);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateVitalMutation = useMutation({
    mutationFn: async () => {
      if (!editingVital) return;
      const { error } = await supabase
        .from("vitals")
        .update({
          weight_kg: vW ? Number(vW) : null,
          height_cm: vH ? Number(vH) : null,
          bp_systolic: vSys ? Number(vSys) : null,
          bp_diastolic: vDia ? Number(vDia) : null,
          heart_rate: vHr ? Number(vHr) : null,
          visit_number: vVisitNum ? Number(vVisitNum) : null,
        } as any)
        .eq("id", editingVital.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("แก้ไขข้อมูลสัญญาณชีพเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      // Update selectedFolderSubject in memory as well
      if (selectedFolderSubject) {
        const updatedVitals = selectedFolderSubject.vitals.map((item: any) => {
          if (item.id === editingVital.id) {
            return {
              ...item,
              weight_kg: vW ? Number(vW) : null,
              height_cm: vH ? Number(vH) : null,
              bp_systolic: vSys ? Number(vSys) : null,
              bp_diastolic: vDia ? Number(vDia) : null,
              heart_rate: vHr ? Number(vHr) : null,
              visit_number: vVisitNum ? Number(vVisitNum) : null,
            };
          }
          return item;
        });
        setSelectedFolderSubject({ ...selectedFolderSubject, vitals: updatedVitals });
      }
      setEditingVital(null);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteVitalMutation = useMutation({
    mutationFn: async (vitalId: string) => {
      const { error } = await supabase.from("vitals").delete().eq("id", vitalId);
      if (error) throw error;
    },
    onSuccess: (_, vitalId) => {
      toast.success("ลบข้อมูลสัญญาณชีพเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      if (selectedFolderSubject) {
        const updatedVitals = selectedFolderSubject.vitals.filter(
          (item: any) => item.id !== vitalId,
        );
        setSelectedFolderSubject({ ...selectedFolderSubject, vitals: updatedVitals });
      }

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const approveSubjectMutation = useMutation({
    mutationFn: async ({
      id,
      subjectCode,
      subjectType,
    }: {
      id: string;
      subjectCode: string;
      subjectType: string;
    }) => {
      const { error } = await supabase
        .from("subjects")
        .update({
          status: "approved",
          subject_code: subjectCode.trim() || null,
          subject_type: subjectType,
        } as never)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อนุมัติและเพิ่มอาสาสมัครเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });
      setApproveOpen(false);
      setApproveSubject(null);

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeSubject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("subjects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("ลบอาสาสมัครเรียบร้อยแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["subjects-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*, vitals(*), lab_sessions(*)")
        .order("created_at", { ascending: false });
      if (error) {
        toast.error("Error loading subjects: " + error.message);
        throw error;
      }
      return (data ?? []).map((s: any) => ({
        ...s,
        health_env_surveys: [
          {
            current_address: s.current_address,
            hometown_address: s.hometown_address,
            residence_duration: s.residence_duration,
            pollution_sources: s.pollution_sources,
            window_frequency: s.window_frequency,
          },
        ],
      }));
    },
  });

  // Load query params to auto-open subject folder
  useEffect(() => {
    if (subjectIdFromSearch && rows.length > 0) {
      const found = rows.find((sub: any) => sub.id === subjectIdFromSearch);
      if (found) {
        setSelectedFolderSubject(found);
      }
    }
  }, [subjectIdFromSearch, rows]);

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("subjects")
        .update({ status: status as never })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("อัปเดตสถานะแล้ว");
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });

      const savedUrl = localStorage.getItem("srm_google_sheet_url");
      if (savedUrl) {
        handleSyncGoogleSheet(savedUrl, true);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const getSubjectStatus = (r: any) => {
    if (r.status === "completed") return "completed";
    if (r.lab_sessions && r.lab_sessions.some((ls: any) => ls.status === "completed")) {
      return "completed";
    }
    return r.status;
  };

  const filtered = rows.filter((r) => {
    const computedStatus = getSubjectStatus(r);
    if (statusFilter !== "all") {
      if (statusFilter === "approved") {
        if (computedStatus !== "approved" && computedStatus !== "completed") return false;
      } else if (computedStatus !== statusFilter) {
        return false;
      }
    }
    if (genderFilter !== "all" && r.gender !== genderFilter) return false;
    if (bmiFilter !== "all" && getBmiCategory(r.bmi).key !== bmiFilter) return false;
    if (allergyFilter !== "all" && r.allergy_group !== allergyFilter) return false;
    if (subjectTypeFilter !== "all" && r.subject_type !== subjectTypeFilter) return false;
    if (!q) return true;
    const s = q.toLowerCase();
    return [r.first_name, r.last_name, r.nickname, r.phone].some((v) =>
      v?.toLowerCase().includes(s),
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    const codeA = a.subject_code || "";
    const codeB = b.subject_code || "";
    if (codeA && codeB) {
      return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: "base" });
    }
    if (codeA) return -1;
    if (codeB) return 1;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });

  const primarySubjects = rows.filter((r) => r.subject_type !== "reserve");
  const totalCount = primarySubjects.length;
  const reserveCount = rows.filter((r) => r.subject_type === "reserve").length;

  const maleCount = primarySubjects.filter((r) => r.gender === "male").length;
  const femaleCount = primarySubjects.filter((r) => r.gender === "female").length;
  const otherCount = primarySubjects.filter((r) => r.gender === "other").length;

  const allergyCount = primarySubjects.filter(
    (r) => r.allergy_group === "allergic" || r.has_allergy === true,
  ).length;
  const nonAllergyCount = totalCount - allergyCount;

  // BMI Category calculations
  const bmiCounts = {
    underweight: primarySubjects.filter((r) => getBmiCategory(r.bmi).key === "underweight").length,
    normal: primarySubjects.filter((r) => getBmiCategory(r.bmi).key === "normal").length,
    overweight: primarySubjects.filter((r) => getBmiCategory(r.bmi).key === "overweight").length,
  };

  const pendingCount = rows.filter((r) => getSubjectStatus(r) === "pending").length;
  const approvedCount = primarySubjects.filter((r) => {
    const st = getSubjectStatus(r);
    return st === "approved" || st === "completed";
  }).length;
  const completedCount = primarySubjects.filter((r) => getSubjectStatus(r) === "completed").length;
  const rejectedCount = rows.filter((r) => getSubjectStatus(r) === "rejected").length;

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">Subjects</h1>
            <Badge
              variant="secondary"
              className="font-semibold bg-muted/60 text-muted-foreground border"
            >
              {totalCount} Total Subjects
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            ภาพรวมข้อมูลผู้เข้าร่วมการทดลอง สถิติกลุ่มตัวอย่าง และประวัติการตรวจ
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setQuotaOpen(true)}
            className="gap-1.5 border-primary/20 hover:border-primary/50 text-xs"
          >
            <Target className="size-4 text-primary" /> เป้าหมายโควตา (Quota)
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-1.5 border-muted-foreground/20 text-xs">
                Export <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem onClick={handleExportSubjects}>
                1. ข้อมูลอาสาสมัคร (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportSignalData}>
                2. ข้อมูลการเก็บสัญญาณ (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportBodyComposition}>
                3. องค์ประกอบร่างกาย (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPostTrialEvaluation}>
                4. แบบประเมินหลังการทดลอง (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportAllCSVs}
                className="font-semibold text-primary focus:text-primary"
              >
                ดาวน์โหลดทั้งหมด (4 ไฟล์)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            onClick={() => setGoogleSheetOpen(true)}
            className="gap-1.5 border-green-500/20 text-xs hover:bg-green-50/10 hover:text-green-600 dark:hover:text-green-400 dark:hover:bg-green-950/10 cursor-pointer"
          >
            <FileSpreadsheet className="size-4 text-green-500" /> Google Sheets
          </Button>
          <Button
            onClick={() => {
              resetForm();
              setSubjectFormOpen(true);
            }}
            className="gap-1.5 text-xs"
          >
            <Plus className="size-4" /> เพิ่มอาสาสมัคร
          </Button>
        </div>
      </header>

      {/* 5. Subject List */}
      <Card id="subject-list-section" className="bg-card border-muted">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base font-semibold flex items-center justify-between">
            <span>All Subjects</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {/* Status Tabs */}
          <div className="flex border-b border-border -mx-4 px-4 pb-2 mb-2 overflow-x-auto scrollbar-none gap-2">
            {[
              { id: "approved", label: "อาสาสมัครจริง" },
              {
                id: "pending",
                label: "คำขอสมัครใหม่",
                count: pendingCount,
                color: "text-rose-600 bg-rose-50 dark:bg-rose-950/20",
              },
              { id: "completed", label: "เสร็จสิ้นการเก็บข้อมูล" },
              { id: "rejected", label: "ไม่ผ่านคุณสมบัติ" },
              { id: "all", label: "ทั้งหมด" },
            ].map((tab) => {
              const showPendingCount = tab.id === "pending" && pendingCount > 0;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 border cursor-pointer whitespace-nowrap shrink-0 relative",
                    statusFilter === tab.id
                      ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold"
                      : "bg-background text-foreground hover:bg-muted border-border",
                  )}
                >
                  <span>{tab.label}</span>
                  {showPendingCount && (
                    <>
                      <span
                        className={cn(
                          "text-[10px] px-1.5 py-0.2 rounded font-bold tabular-nums min-w-[16px] text-center",
                          statusFilter === tab.id
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : tab.color,
                        )}
                      >
                        {tab.count}
                      </span>
                      <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search subject..."
                className="pl-8 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2 w-full md:w-auto items-center md:justify-end">
              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger className="w-28 h-9 text-xs">
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Gender: All</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>

              <Select value={bmiFilter} onValueChange={setBmiFilter}>
                <SelectTrigger className="w-32 h-9 text-xs">
                  <SelectValue placeholder="BMI Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">BMI: All</SelectItem>
                  <SelectItem value="underweight">Underweight</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="overweight">Overweight</SelectItem>
                </SelectContent>
              </Select>

              <Select value={allergyFilter} onValueChange={setAllergyFilter}>
                <SelectTrigger className="w-36 h-9 text-xs">
                  <SelectValue placeholder="Allergy" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Allergy: All</SelectItem>
                  <SelectItem value="allergic">Allergic (Yes)</SelectItem>
                  <SelectItem value="non_allergic">No Allergy (No)</SelectItem>
                </SelectContent>
              </Select>

              <Select value={subjectTypeFilter} onValueChange={setSubjectTypeFilter}>
                <SelectTrigger className="w-36 h-9 text-xs">
                  <SelectValue placeholder="ประเภทซับเจค" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ประเภท: ทั้งหมด</SelectItem>
                  <SelectItem value="internal">บุคลากร/นิสิตภายใน</SelectItem>
                  <SelectItem value="external">บุคคลภายนอก</SelectItem>
                  <SelectItem value="reserve">อาสาสมัครสำรอง</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="ghost"
                onClick={() => {
                  setQ("");
                  setGenderFilter("all");
                  setBmiFilter("all");
                  setAllergyFilter("all");
                  setSubjectTypeFilter("all");
                  setStatusFilter("approved");
                }}
                className="h-9 px-3 text-xs text-muted-foreground hover:text-primary gap-1"
              >
                <X className="size-3.5" /> Reset
              </Button>
            </div>
          </div>

          <div className="border rounded-xl overflow-hidden bg-card">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs font-bold py-3 text-left pl-6">
                    Subject ID
                  </TableHead>
                  <TableHead className="text-xs font-bold py-3 text-left">Gender</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-left">Age</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-left">BMI</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-left">BMI Category</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-left">Allergy</TableHead>

                  <TableHead className="text-xs font-bold py-3 text-left">Last Session</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((r) => {
                  const bmiCat = getBmiCategory(r.bmi);

                  let statusLabel = "Active";
                  let statusColor = "bg-emerald-500";
                  if (r.status === "pending") {
                    statusLabel = "Pending";
                    statusColor = "bg-amber-500";
                  } else if (r.status === "rejected") {
                    statusLabel = "Inactive";
                    statusColor = "bg-zinc-400";
                  }

                  const lastSessionDate = (() => {
                    if (!Array.isArray(r.lab_sessions) || r.lab_sessions.length === 0) return "-";
                    const validTimes = r.lab_sessions
                      .filter(
                        (s: any) =>
                          (s.status === "completed" || s.status === "in_progress") &&
                          s.scheduled_at,
                      )
                      .map((s: any) => new Date(s.scheduled_at).getTime())
                      .filter((t: number) => !isNaN(t) && t > 0);
                    if (validTimes.length === 0) return "-";
                    const latestTime = Math.max(...validTimes);
                    return formatDateSafe(latestTime, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });
                  })();

                  return (
                    <TableRow key={r.id} className="hover:bg-muted/15">
                      <TableCell className="py-3 font-semibold text-xs text-left pl-6">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "size-8 rounded-full flex items-center justify-center border shadow-xs shrink-0",
                              r.gender === "female"
                                ? "bg-accent/40 border-accent/30 text-primary"
                                : r.gender === "male"
                                  ? "bg-secondary/40 border-secondary/30 text-secondary-foreground"
                                  : "bg-muted text-muted-foreground",
                            )}
                          >
                            <User className="size-4 opacity-75" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-foreground text-xs leading-none">
                                {r.subject_code || "รอการอนุมัติ"}
                              </p>
                              {r.subject_type && (
                                <span
                                  className={cn(
                                    "text-[9px] px-1.5 py-0.2 rounded font-medium border",
                                    r.subject_type === "internal"
                                      ? "bg-accent text-accent-foreground border-accent-foreground/20"
                                      : r.subject_type === "reserve"
                                        ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                        : "bg-secondary text-secondary-foreground border-secondary-foreground/25",
                                  )}
                                >
                                  {r.subject_type === "internal"
                                    ? "ภายใน"
                                    : r.subject_type === "reserve"
                                      ? "สำรอง"
                                      : "ภายนอก"}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1 whitespace-nowrap">
                              {r.first_name} {r.last_name}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-xs capitalize text-left">
                        {r.gender === "male" ? "Male" : r.gender === "female" ? "Female" : "Other"}
                      </TableCell>
                      <TableCell className="py-3 text-xs text-left font-semibold tabular-nums">
                        {r.age}
                      </TableCell>
                      <TableCell className="py-3 text-xs text-left font-semibold tabular-nums">
                        {Number(r.bmi || 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="py-3 text-xs text-left font-medium text-foreground">
                        {bmiCat.label}
                      </TableCell>
                      <TableCell className="py-3 text-xs text-left font-medium text-foreground">
                        {r.allergy_group === "allergic" || r.has_allergy === true
                          ? "Allergy"
                          : "No Allergy"}
                      </TableCell>

                      <TableCell className="py-3 text-xs text-left font-mono tabular-nums text-muted-foreground">
                        {lastSessionDate}
                      </TableCell>
                      <TableCell className="py-3 text-right pr-6 space-x-1.5 whitespace-nowrap">
                        {r.status === "pending" ? (
                          <>
                            <Button
                              size="xs"
                              className="bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] h-7 px-2.5 font-semibold gap-1 inline-flex items-center cursor-pointer border border-transparent shadow-xs"
                              onClick={() => {
                                setApproveSubject(r);
                                const codes = rows
                                  .map((x: any) => x.subject_code)
                                  .filter((c): c is string => !!c && c.startsWith("S"));
                                let nextNum = 1;
                                if (codes.length > 0) {
                                  const nums = codes
                                    .map((c) => parseInt(c.slice(1)))
                                    .filter((n) => !isNaN(n));
                                  if (nums.length > 0) {
                                    nextNum = Math.max(...nums) + 1;
                                  }
                                }
                                setApproveCode(`S${String(nextNum).padStart(2, "0")}`);
                                setApproveType("internal");
                                setApproveOpen(true);
                              }}
                            >
                              <Check className="size-3" /> อนุมัติ
                            </Button>
                            <Button
                              size="xs"
                              variant="outline"
                              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 dark:border-rose-900/30 text-[11px] h-7 px-2.5 cursor-pointer"
                              onClick={() => {
                                if (
                                  confirm(
                                    `ไม่อนุมัติใบสมัครของคุณ "${r.first_name} ${r.last_name}" ใช่หรือไม่?`,
                                  )
                                ) {
                                  setStatus.mutate({ id: r.id, status: "rejected" });
                                }
                              }}
                            >
                              ปฏิเสธ
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 animate-fade-in cursor-pointer text-muted-foreground hover:text-primary"
                              title="นัดหมายการทดลอง / เพิ่มรอบ"
                              onClick={() => {
                                navigate({
                                  to: "/admin/section-record",
                                  search: { addForSubject: r.id },
                                });
                              }}
                            >
                              <Calendar className="size-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 animate-fade-in cursor-pointer"
                              title="เปิดแฟ้มประวัติส่วนตัว"
                              onClick={() => {
                                setSelectedFolderSubject(r);
                                setDetailTab("personal");
                              }}
                            >
                              <Eye className="size-4 text-muted-foreground hover:text-foreground" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                              onClick={() => {
                                setEditingSubject(r);
                                setTitle(r.title || "");
                                setFirstName(r.first_name);
                                setLastName(r.last_name);
                                setNickname(r.nickname || "");
                                setGender(r.gender);
                                setAge(String(r.age));
                                setWeightKg(String(r.weight_kg));
                                setHeightCm(String(r.height_cm));
                                setPhone(r.phone || "");
                                setContactChannel(r.contact_channel || "");
                                setAvailableTimes(
                                  Array.isArray(r.available_times) ? r.available_times : [],
                                );
                                setAllergyGroup(r.allergy_group || "non_allergic");
                                setAllergyDiagnosed(r.allergy_diagnosed || "");
                                setAllergySymptoms(
                                  Array.isArray(r.allergy_symptoms) ? r.allergy_symptoms : [],
                                );
                                setSymptomFrequency(r.symptom_frequency || "");
                                setLifeImpact(r.life_impact || "");
                                setAntihistamineUse(r.antihistamine_use || "");
                                setRespiratoryDisease(r.respiratory_disease || "");
                                setSmoking(r.smoking || "never");
                                setSubjectCode(r.subject_code || "");
                                setSubjectType(r.subject_type || "external");
                                setBankName(r.bank_name || "");
                                setBankAccountNumber(r.bank_account_number || "");
                                setBankAccountName(r.bank_account_name || "");
                                setPromptpayNumber(r.promptpay_number || "");
                                setBirthDate(r.birth_date || "");
                                setBmiNotes(r.bmi_notes || "");
                                setSubjectFormOpen(true);
                              }}
                            >
                              <MoreVertical className="size-4" />
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {sorted.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-16 text-muted-foreground">
                      <FolderOpen className="size-10 mx-auto text-muted-foreground/45 mb-2" />
                      ไม่พบข้อมูลผู้เข้าร่วมการทดลอง
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 4. Detailed Folder Drawer/Modal Dialog */}
      {selectedFolderSubject && (
        <Dialog
          open={!!selectedFolderSubject}
          onOpenChange={(o) => !o && setSelectedFolderSubject(null)}
        >
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto overflow-x-hidden p-0 gap-0 rounded-xl border [&>button]:hidden">
            <SafeDialogContent onClose={() => setSelectedFolderSubject(null)}>
              {/* Folder Header */}
              <div
                className={cn(
                  "p-6 border-b flex justify-between items-start",
                  selectedFolderSubject.gender === "female"
                    ? "bg-purple-50/60 dark:bg-purple-950/30"
                    : "bg-sky-50/60 dark:bg-sky-950/30",
                )}
              >
                <div className="space-y-1">
                  <div
                    className={cn(
                      "text-[10px] font-bold w-fit px-2 py-0.5 rounded uppercase tracking-wider",
                      selectedFolderSubject.gender === "female"
                        ? "text-purple-800 dark:text-purple-400 bg-purple-100/60 dark:bg-purple-950/50"
                        : "text-sky-800 dark:text-sky-400 bg-sky-100/60 dark:bg-sky-950/50",
                    )}
                  >
                    แฟ้มประวัติส่วนตัว: {selectedFolderSubject.subject_code || "รอยืนยันรหัส"}
                  </div>
                  <DialogTitle className="text-xl font-bold flex items-center gap-2">
                    <FolderOpen
                      className={cn(
                        "size-5",
                        selectedFolderSubject.gender === "female"
                          ? "text-purple-500"
                          : "text-sky-500",
                      )}
                    />
                    {selectedFolderSubject.first_name} {selectedFolderSubject.last_name}
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground font-medium">
                    เบอร์โทรศัพท์: {selectedFolderSubject.phone || "-"}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => {
                        const r = selectedFolderSubject;
                        setEditingSubject(r);
                        setTitle(r.title || "");
                        setFirstName(r.first_name);
                        setLastName(r.last_name);
                        setNickname(r.nickname || "");
                        setGender(r.gender);
                        setAge(String(r.age));
                        setWeightKg(String(r.weight_kg));
                        setHeightCm(String(r.height_cm));
                        setPhone(r.phone || "");
                        setContactChannel(r.contact_channel || "");
                        setAvailableTimes(
                          Array.isArray(r.available_times) ? r.available_times : [],
                        );
                        setAllergyGroup(r.allergy_group || "non_allergic");
                        setAllergyDiagnosed(r.allergy_diagnosed || "");
                        setAllergySymptoms(
                          Array.isArray(r.allergy_symptoms) ? r.allergy_symptoms : [],
                        );
                        setSymptomFrequency(r.symptom_frequency || "");
                        setLifeImpact(r.life_impact || "");
                        setAntihistamineUse(r.antihistamine_use || "");
                        setRespiratoryDisease(r.respiratory_disease || "");
                        setSmoking(r.smoking || "never");
                        setSubjectCode(r.subject_code || "");
                        setSubjectType(r.subject_type || "external");
                        setBankName(r.bank_name || "");
                        setBankAccountNumber(r.bank_account_number || "");
                        setBankAccountName(r.bank_account_name || "");
                        setPromptpayNumber(r.promptpay_number || "");
                        setBirthDate(r.birth_date || "");
                        setBmiNotes(r.bmi_notes || "");

                        setCurrentAddress(r.current_address || "");
                        setHometownAddress(r.hometown_address || "");
                        setResidenceDuration(r.residence_duration || "");
                        setWindowFrequency(r.window_frequency || "");

                        let sn: any = {};
                        if (r.notes) {
                          try {
                            sn = typeof r.notes === "string" ? JSON.parse(r.notes) : r.notes;
                          } catch (e) {}
                        }
                        setHometownMatch(sn.hometown_match || "");
                        setAcFrequency(sn.ac_frequency || "");
                        setAirPurifierUse(sn.air_purifier_use || "");
                        setAirPurifierHours(sn.air_purifier_hours || "");
                        setFilterChangeFrequency(sn.filter_change_frequency || "");
                        setFilterChangeOther(sn.filter_change_other || "");
                        setSmokingStatus(sn.smoking_status || r.smoking || "");
                        setSmokingDuration(sn.smoking_duration || "");
                        setFamilySmoking(sn.family_smoking || "");
                        setMedicalDiagnosisRespiratory(sn.medical_diagnosis_respiratory || "");
                        setMedicalDiagnosisDetails(sn.medical_diagnosis_details || "");

                        setSelectedFolderSubject(null);
                      }}
                    >
                      <Edit className="size-3 mr-1" /> แก้ไขประวัติ
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => setSelectedFolderSubject(null)}
                    >
                      <X className="size-3 mr-1" /> ปิดแฟ้มประวัติ
                    </Button>
                  </div>
                </div>
              </div>
              {/* Custom Styled Folder Tabs (Angled overlap style like in the mockup image) */}
              <div
                className={cn(
                  "flex px-6 pt-3 gap-0.5 border-b border-border/60",
                  selectedFolderSubject.gender === "female"
                    ? "bg-purple-50/20 dark:bg-purple-950/10"
                    : "bg-sky-50/20 dark:bg-sky-950/10",
                )}
              >
                <button
                  onClick={() => setDetailTab("personal")}
                  className={cn(
                    "px-5 py-2.5 text-xs font-semibold rounded-t-xl transition-all duration-200 relative border-t border-x cursor-pointer",
                    detailTab === "personal"
                      ? "bg-background text-primary border-border z-10 -mb-[1px] shadow-xs font-bold"
                      : "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <User className="size-3.5" />
                    ข้อมูลส่วนตัว
                  </span>
                </button>
                <button
                  onClick={() => setDetailTab("before")}
                  className={cn(
                    "px-5 py-2.5 text-xs font-semibold rounded-t-xl transition-all duration-200 relative border-t border-x cursor-pointer",
                    detailTab === "before"
                      ? "bg-background text-primary border-border z-10 -mb-[1px] shadow-xs font-bold"
                      : "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <ClipboardList className="size-3.5" />
                    ข้อมูลก่อนการทดลอง
                  </span>
                </button>
                <button
                  onClick={() => setDetailTab("during")}
                  className={cn(
                    "px-5 py-2.5 text-xs font-semibold rounded-t-xl transition-all duration-200 relative border-t border-x cursor-pointer",
                    detailTab === "during"
                      ? "bg-background text-primary border-border z-10 -mb-[1px] shadow-xs font-bold"
                      : "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <Activity className="size-3.5" />
                    ข้อมูลระหว่างการทดลอง
                  </span>
                </button>
              </div>

              {/* Folder Details Body */}
              <div className="p-6 min-h-[350px]">
                {/* Tab 1: ข้อมูลส่วนตัว */}
                {detailTab === "personal" && (
                  <div className="space-y-5 animate-in fade-in duration-200">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <User className="size-4 text-primary" />
                          ข้อมูลประวัติทางกายภาพและรายละเอียดทั่วไป
                        </h4>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs bg-primary/5 text-primary hover:bg-primary/10 border-primary/20"
                          onClick={() => openFolderPersonalEdit(selectedFolderSubject)}
                        >
                          <Edit className="size-3 mr-1" /> แก้ไขข้อมูลส่วนตัว
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-muted/20 p-4 rounded-xl border border-border/40">
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">ชื่อเล่น</p>
                          <p className="text-sm font-semibold">
                            {selectedFolderSubject.nickname || "-"}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">เพศ</p>
                          <p className="text-sm font-semibold">
                            {selectedFolderSubject.gender === "male"
                              ? "ชาย"
                              : selectedFolderSubject.gender === "female"
                                ? "หญิง"
                                : "อื่นๆ"}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">อายุ</p>
                          <p className="text-sm font-semibold">{selectedFolderSubject.age} ปี</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">ดัชนีมวลกาย (BMI)</p>
                          <p className="text-sm font-semibold">
                            {Number(selectedFolderSubject.bmi || 0).toFixed(1)}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              ({getBmiCategory(selectedFolderSubject.bmi).label})
                            </span>
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">น้ำหนัก / ส่วนสูง</p>
                          <p className="text-sm font-semibold">
                            {selectedFolderSubject.weight_kg} kg / {selectedFolderSubject.height_cm}{" "}
                            cm
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">วัน/เดือน/ปี เกิด</p>
                          <p className="text-sm font-semibold">
                            {formatDateSafe(selectedFolderSubject.birth_date)}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground">กลุ่มโรคภูมิแพ้</p>
                          <Badge
                            variant={
                              selectedFolderSubject.allergy_group === "allergic"
                                ? "secondary"
                                : "outline"
                            }
                            className="text-[10px] mt-0.5 font-normal"
                          >
                            {selectedFolderSubject.allergy_group === "allergic"
                              ? "กลุ่มภูมิแพ้"
                              : "ไม่ใช่ภูมิแพ้"}
                          </Badge>
                        </div>
                        <div className="space-y-0.5 col-span-2">
                          <p className="text-[10px] text-muted-foreground">หมายเหตุเกณฑ์ BMI</p>
                          <p className="text-xs font-semibold text-muted-foreground truncate">
                            {selectedFolderSubject.bmi_notes || "-"}
                          </p>
                        </div>
                        <div className="space-y-0.5 col-span-2">
                          <p className="text-[10px] text-muted-foreground">ที่อยู่อาศัย</p>
                          <p className="text-xs font-semibold text-muted-foreground truncate">
                            {selectedFolderSubject.current_address || "ไม่ได้ระบุที่อยู่"}
                          </p>
                        </div>
                        <div className="space-y-0.5 col-span-2">
                          <p className="text-[10px] text-muted-foreground">
                            วันเวลาที่สะดวกเข้าร่วมการทดลอง
                          </p>
                          <p className="text-xs font-semibold text-muted-foreground truncate">
                            {Array.isArray(selectedFolderSubject.available_times) &&
                            selectedFolderSubject.available_times.length > 0
                              ? selectedFolderSubject.available_times.join(", ")
                              : "-"}
                          </p>
                        </div>
                        <div className="space-y-0.5 col-span-2">
                          <p className="text-[10px] text-muted-foreground">ช่องทางการติดต่อ</p>
                          <div className="text-xs font-semibold text-foreground space-y-0.5 mt-1">
                            <div>
                              <span className="text-muted-foreground font-medium text-[10px]">
                                เบอร์โทร:
                              </span>{" "}
                              {selectedFolderSubject.phone || "-"}
                            </div>
                            {selectedFolderSubject.email && (
                              <div>
                                <span className="text-muted-foreground font-medium text-[10px]">
                                  อีเมล:
                                </span>{" "}
                                {selectedFolderSubject.email}
                              </div>
                            )}
                            {selectedFolderSubject.contact_channel && (
                              <div>
                                <span className="text-muted-foreground font-medium text-[10px]">
                                  สำรอง (FB/IG/Line):
                                </span>{" "}
                                {selectedFolderSubject.contact_channel}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Quota group status for this subject */}
                      {(() => {
                        const getQuotaBmiCategory = (bmiVal: number | null) => {
                          if (!bmiVal) return "normal";
                          if (bmiVal < 18.5) return "underweight";
                          if (bmiVal < 25.0) return "normal";
                          return "overweight";
                        };

                        const targetBmiCat = getQuotaBmiCategory(selectedFolderSubject.bmi);
                        const effectiveAllergyGroup =
                          selectedFolderSubject.allergy_group ||
                          (selectedFolderSubject.has_allergy ? "allergic" : "non_allergic");

                        const matchingQuota = quotaRows.find(
                          (r) =>
                            r.gender === selectedFolderSubject.gender &&
                            r.bmi_category === targetBmiCat &&
                            r.allergy_group === effectiveAllergyGroup,
                        );

                        if (!matchingQuota) return null;

                        if (selectedFolderSubject.subject_type === "reserve") {
                          const hasQuotaSlot =
                            matchingQuota &&
                            (matchingQuota.current_count ?? 0) < (matchingQuota.target_count ?? 0);
                          return (
                            <div className="mt-4 p-4 rounded-xl border bg-amber-500/10 border-amber-500/30 space-y-2 animate-in fade-in duration-200">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                  <Target className="size-3.5 text-amber-600" /> สถานะประเภท:
                                  อาสาสมัครสำรอง (Reserve)
                                </span>
                                <Badge className="bg-amber-500 text-white font-bold text-[10px] px-2 h-5">
                                  สำรอง
                                </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                อาสาสมัครท่านนี้อยู่ในสถานะสำรอง (ไม่ถูกนับรวมในโควตาหลัก) —
                                โควตาหลักประจำกลุ่มปัจจุบัน:{" "}
                                <span className="font-bold text-foreground">
                                  {matchingQuota
                                    ? `${matchingQuota.current_count ?? 0} / ${matchingQuota.target_count ?? 0} คน`
                                    : "-"}
                                </span>
                              </p>
                              {hasQuotaSlot ? (
                                <div className="text-emerald-600 dark:text-emerald-400 font-bold text-[11px] flex items-center gap-1 mt-1">
                                  ✓ มีโควตาหลักประจำกลุ่มว่างแล้ว! คุณสามารถกด [แก้ไขข้อมูลส่วนตัว]
                                  เพื่อปรับเป็น ภายใน หรือ ภายนอก ได้
                                </div>
                              ) : (
                                <div className="text-amber-600 dark:text-amber-400 text-[11px] mt-1">
                                  ℹ โควตาหลักประจำกลุ่มเต็มอยู่
                                  หากมีสิทธิ์ว่างสามารถย้ายเป็นซับเจคจริงได้
                                </div>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div className="mt-4 p-4 rounded-xl border bg-muted/10 border-border/60 space-y-2 animate-in fade-in duration-200">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-muted-foreground flex items-center gap-1.5">
                                <Target className="size-3.5 text-primary" /> สถานะโควตาประจำกลุ่ม
                                (เพศ × BMI × ภูมิแพ้)
                              </span>
                              <span className="font-bold text-primary">
                                {matchingQuota.current_count ?? 0} /{" "}
                                {matchingQuota.target_count ?? 0} คน
                              </span>
                            </div>

                            <Progress
                              value={
                                matchingQuota.target_count
                                  ? ((matchingQuota.current_count ?? 0) /
                                      matchingQuota.target_count) *
                                    100
                                  : 0
                              }
                              className="h-2 bg-muted"
                            />

                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>
                                กลุ่ม: {selectedFolderSubject.gender === "male" ? "ชาย" : "หญิง"} ×{" "}
                                {targetBmiCat === "underweight"
                                  ? "น้ำหนักน้อย"
                                  : targetBmiCat === "normal"
                                    ? "น้ำหนักปกติ"
                                    : "น้ำหนักเกิน"}{" "}
                                ×{" "}
                                {selectedFolderSubject.allergy_group === "allergic"
                                  ? "มีภูมิแพ้"
                                  : "ไม่มีภูมิแพ้"}
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Bank Details section - ONLY for external subjects */}
                      {selectedFolderSubject.subject_type === "external" && (
                        <div className="mt-4 p-4 rounded-xl border border-sky-200/60 dark:border-sky-900/30 bg-sky-50/20 dark:bg-sky-950/10 space-y-3 animate-in fade-in duration-300">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                              <CreditCard className="size-4 text-sky-500" /> ช่องทางโอนเงินค่าตอบแทน
                              (เฉพาะอาสาสมัครภายนอก)
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs bg-sky-50 text-sky-700 hover:bg-sky-100 border-sky-200 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-800/40"
                              onClick={() => openFolderBankEdit(selectedFolderSubject)}
                            >
                              <Edit className="size-3 mr-1" /> แก้ไขข้อมูลการโอนเงิน
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="space-y-0.5">
                              <p className="text-[10px] text-muted-foreground">ชื่อธนาคาร</p>
                              <p className="text-sm font-semibold text-foreground">
                                {selectedFolderSubject.bank_name || "-"}
                              </p>
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-[10px] text-muted-foreground">เลขที่บัญชีธนาคาร</p>
                              <p className="text-sm font-semibold text-foreground font-mono">
                                {selectedFolderSubject.bank_account_number || "-"}
                              </p>
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-[10px] text-muted-foreground">ชื่อบัญชีธนาคาร</p>
                              <p className="text-sm font-semibold text-foreground">
                                {selectedFolderSubject.bank_account_name || "-"}
                              </p>
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-[10px] text-muted-foreground">
                                เบอร์พร้อมเพย์ (PromptPay)
                              </p>
                              <p className="text-sm font-semibold text-foreground font-mono">
                                {selectedFolderSubject.promptpay_number || "-"}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 2: ข้อมูลก่อนการทดลอง */}
                {detailTab === "before" &&
                  (() => {
                    const surveyNotes = (() => {
                      if (!selectedFolderSubject.notes) return {};
                      try {
                        const parsed =
                          typeof selectedFolderSubject.notes === "string"
                            ? JSON.parse(selectedFolderSubject.notes)
                            : selectedFolderSubject.notes;
                        return parsed && typeof parsed === "object" ? parsed : {};
                      } catch (e) {
                        return {};
                      }
                    })();

                    return (
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <Heart className="size-4 text-rose-500" />
                            องค์ประกอบร่างกาย (Body Composition)
                          </h4>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-[10px]"
                            onClick={() => {
                              setVitalsFor({
                                id: selectedFolderSubject.id,
                                name: `${selectedFolderSubject.first_name} ${selectedFolderSubject.last_name}`,
                              });
                            }}
                          >
                            จัดการสัญญาณชีพ / องค์ประกอบร่างกาย
                          </Button>
                        </div>
                        {!Array.isArray(selectedFolderSubject.vitals) ||
                        selectedFolderSubject.vitals.length === 0 ? (
                          <div className="text-center py-6 border rounded-xl text-xs text-muted-foreground bg-muted/10 border-dashed">
                            ไม่มีประวัติสัญญาณชีพที่ถูกบันทึก
                          </div>
                        ) : (
                          <div className="border rounded-xl overflow-hidden max-h-40 overflow-y-auto text-xs">
                            <table className="w-full text-left">
                              <thead className="bg-muted text-[10px] uppercase text-muted-foreground">
                                <tr>
                                  <th className="px-4 py-2">วันที่ตรวจ</th>
                                  <th className="px-4 py-2">น้ำหนัก (kg)</th>
                                  <th className="px-4 py-2">ส่วนสูง (cm)</th>
                                  <th className="px-4 py-2">ความดัน (bp)</th>
                                  <th className="px-4 py-2">ชีพจร (hr)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {(() => {
                                  const vitalsArr = Array.isArray(selectedFolderSubject.vitals)
                                    ? selectedFolderSubject.vitals
                                    : [];
                                  const sortedVitalsAsc = [...vitalsArr].sort(
                                    (a: any, b: any) =>
                                      (new Date(a?.recorded_at || 0).getTime() || 0) -
                                      (new Date(b?.recorded_at || 0).getTime() || 0),
                                  );
                                  const v = sortedVitalsAsc.reduce((acc: any, curr: any) => {
                                    const merged = { ...acc };
                                    for (const key in curr) {
                                      if (
                                        curr[key] !== null &&
                                        curr[key] !== undefined &&
                                        curr[key] !== ""
                                      ) {
                                        merged[key] = curr[key];
                                      }
                                    }
                                    return merged;
                                  }, {});
                                  if (!v || !v.id) return null;

                                  return (
                                    <Fragment key={v.id}>
                                      <tr className="hover:bg-muted/30 border-b-0">
                                        <td className="px-4 py-2 font-medium">
                                          {formatDateSafe(v.recorded_at, { dateStyle: "short" })}{" "}
                                          {formatTimeSafe(v.recorded_at, {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}{" "}
                                          น.
                                        </td>
                                        <td className="px-4 py-2 tabular-nums">
                                          {v.weight_kg ?? "-"} kg
                                        </td>
                                        <td className="px-4 py-2 tabular-nums">
                                          {v.height_cm ?? "-"} cm
                                        </td>
                                        <td className="px-4 py-2 tabular-nums">
                                          {v.bp_systolic ?? "-"}/{v.bp_diastolic ?? "-"} mmHg
                                        </td>
                                        <td className="px-4 py-2 tabular-nums">
                                          {v.heart_rate ?? "-"} bpm
                                        </td>
                                      </tr>
                                      {(v.body_age ||
                                        v.body_fat_pct ||
                                        v.body_fat_kg ||
                                        v.muscle_pct ||
                                        v.muscle_kg ||
                                        v.fat_free_mass_kg ||
                                        v.bone_mass_kg ||
                                        v.bmr ||
                                        v.body_water_pct ||
                                        v.protein ||
                                        v.skeletal_muscle_kg ||
                                        v.visceral_fat_index ||
                                        v.body_comp_notes) && (
                                        <tr className="bg-muted/5">
                                          <td colSpan={6} className="px-4 pb-3 pt-0">
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-purple-500/5 dark:bg-purple-950/10 p-3 rounded-lg border border-purple-500/10 dark:border-purple-900/30">
                                              <div>
                                                <span className="text-muted-foreground">
                                                  อายุร่างกาย:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.body_age ?? "-"} ปี
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  ไขมันร่างกาย (BF%):
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.body_fat_pct ?? "-"}%
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  มวลไขมัน:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.body_fat_kg ?? "-"} kg
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  มวลกล้ามเนื้อ (%):
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.muscle_pct ?? "-"}%
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  มวลกล้ามเนื้อ:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.muscle_kg ?? "-"} kg
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  มวลไม่มีไขมัน:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.fat_free_mass_kg ?? "-"} kg
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  มวลกระดูก:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.bone_mass_kg ?? "-"} kg
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">BMR:</span>{" "}
                                                <span className="font-semibold">
                                                  {v.bmr ?? "-"} kcal
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  น้ำในร่างกาย:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.body_water_pct ?? "-"}%
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  โปรตีน:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.protein ?? "-"}%
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  กล้ามเนื้อลาย:
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.skeletal_muscle_kg ?? "-"} kg
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-muted-foreground">
                                                  ไขมันช่องท้อง (VFI):
                                                </span>{" "}
                                                <span className="font-semibold">
                                                  {v.visceral_fat_index ?? "-"}
                                                </span>
                                              </div>
                                              {v.body_comp_notes && (
                                                <div className="col-span-2 sm:col-span-4 mt-1 border-t pt-1.5 text-[10px] text-muted-foreground">
                                                  <span className="font-bold">หมายเหตุ:</span>{" "}
                                                  {v.body_comp_notes}
                                                </div>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      )}
                                    </Fragment>
                                  );
                                })()}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* ข้อมูลประวัติสุขภาพเบื้องต้น (บันทึกตอนสมัครโดยอาสาสมัคร) */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                              <FileText className="size-4 text-primary" />
                              ประวัติสุขภาพเบื้องต้น (บันทึกตอนสมัครโดยอาสาสมัคร)
                            </h4>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs bg-primary/5 text-primary hover:bg-primary/10 border-primary/20"
                              onClick={() => openFolderHealthEdit(selectedFolderSubject)}
                            >
                              <Edit className="size-3 mr-1" /> แก้ไขประวัติสุขภาพ
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-3 bg-muted/20 p-4 rounded-xl border border-border/40 text-xs">
                            <p>
                              กลุ่มโรคภูมิแพ้:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.allergy_group === "allergic"
                                  ? "กลุ่มภูมิแพ้"
                                  : "ไม่ใช่กลุ่มภูมิแพ้"}
                              </span>
                            </p>
                            <p>
                              ได้รับการวินิจฉัยจากแพทย์:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.allergy_diagnosed === "yes" ? (
                                  <Badge
                                    variant="outline"
                                    className="w-24 justify-center text-[10px] font-bold bg-accent text-accent-foreground border-accent/20 dark:bg-accent/20 dark:text-accent-foreground"
                                  >
                                    ใช่ (โดยแพทย์)
                                  </Badge>
                                ) : selectedFolderSubject.allergy_diagnosed === "no" ? (
                                  "ไม่ใช่ (ไม่เคยพบแพทย์)"
                                ) : selectedFolderSubject.allergy_diagnosed === "unsure" ? (
                                  "ไม่แน่ใจ"
                                ) : (
                                  "-"
                                )}
                              </span>
                            </p>
                            <p className="col-span-2">
                              อาการแพ้เมื่อสัมผัสฝุ่น:{" "}
                              <span className="font-semibold">
                                {Array.isArray(selectedFolderSubject.allergy_symptoms) &&
                                selectedFolderSubject.allergy_symptoms.length > 0
                                  ? selectedFolderSubject.allergy_symptoms.join(", ")
                                  : "ไม่มี / ไม่ได้ระบุ"}
                              </span>
                            </p>
                            <p className="col-span-2">
                              โรคระบบทางเดินหายใจอื่น:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.respiratory_disease || "-"}
                              </span>
                            </p>
                            <p>
                              พฤติกรรมสูบบุหรี่:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.smoking === "never"
                                  ? "ไม่เคยสูบ"
                                  : selectedFolderSubject.smoking === "former"
                                    ? "เคยสูบ (เลิกแล้ว)"
                                    : selectedFolderSubject.smoking === "current"
                                      ? "สูบประจำ"
                                      : "-"}
                              </span>
                            </p>
                            <p>
                              ความถี่การแสดงอาการ:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.symptom_frequency === "none"
                                  ? "ไม่มีอาการ"
                                  : selectedFolderSubject.symptom_frequency === "rare"
                                    ? "นาน ๆ ครั้ง"
                                    : selectedFolderSubject.symptom_frequency === "weekly"
                                      ? "สัปดาห์ละครั้ง"
                                      : selectedFolderSubject.symptom_frequency === "daily"
                                        ? "เกือบทุกวัน / ทุกวัน"
                                        : "-"}
                              </span>
                            </p>
                            <p className="col-span-2">
                              ประวัติโรคหัวใจ/หลอดเลือด/ระบบประสาท:{" "}
                              <span className="font-semibold text-rose-600 dark:text-rose-400">
                                {surveyNotes.medical_diagnosis_respiratory === "yes"
                                  ? "มี"
                                  : "ไม่มี"}
                              </span>
                            </p>
                            {surveyNotes.medical_diagnosis_details && (
                              <p className="col-span-2">
                                รายละเอียดโรคประจำตัว:{" "}
                                <span className="font-semibold">
                                  {surveyNotes.medical_diagnosis_details}
                                </span>
                              </p>
                            )}
                            <p className="col-span-2">
                              ผลกระทบของฝุ่นต่อชีวิตประจำวัน:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.life_impact || "-"}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Environmental and Health Survey */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                              <FileText className="size-4 text-emerald-600" />
                              แบบสำรวจสิ่งแวดล้อมและสุขภาพเพิ่มเติม (บันทึกโดย Admin)
                            </h4>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/40"
                              onClick={() => openFolderSurveyEdit(selectedFolderSubject)}
                            >
                              <Edit className="size-3 mr-1" /> แก้ไขแบบสำรวจ
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-3 bg-muted/20 p-4 rounded-xl border border-border/40 text-xs">
                            <p className="col-span-2">
                              ที่อยู่ปัจจุบัน:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.current_address || "-"}
                              </span>
                            </p>
                            <p>
                              ภูมิลำเนาเดิม:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.hometown_address || "-"}
                              </span>
                            </p>
                            <p>
                              ระยะเวลาพำนักในปัจจุบัน:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.residence_duration || "-"}
                              </span>
                            </p>
                            <p>
                              ตรงกับที่อยู่ภูมิลำเนาเดิม:{" "}
                              <span className="font-semibold">
                                {surveyNotes.hometown_match === "yes"
                                  ? "ใช่"
                                  : surveyNotes.hometown_match === "no"
                                    ? "ไม่ใช่"
                                    : "-"}
                              </span>
                            </p>
                            <p>
                              การเปิดหน้าต่างรับลม:{" "}
                              <span className="font-semibold">
                                {selectedFolderSubject.window_frequency || "-"}
                              </span>
                            </p>
                            <p>
                              การใช้งานเครื่องปรับอากาศ:{" "}
                              <span className="font-semibold">
                                {surveyNotes.ac_frequency || "-"}
                              </span>
                            </p>
                            <p>
                              การใช้งานเครื่องฟอกอากาศ:{" "}
                              <span className="font-semibold">
                                {surveyNotes.air_purifier_use || "-"}
                              </span>
                            </p>
                            {surveyNotes.air_purifier_hours && (
                              <p>
                                ชั่วโมงเปิดเครื่องฟอกอากาศ:{" "}
                                <span className="font-semibold">
                                  {surveyNotes.air_purifier_hours} ชม./วัน
                                </span>
                              </p>
                            )}
                            <p>
                              การเปลี่ยนแผ่นกรองอากาศ:{" "}
                              <span className="font-semibold">
                                {surveyNotes.filter_change_frequency || "-"}
                              </span>
                            </p>
                            {surveyNotes.filter_change_other && (
                              <p>
                                รายละเอียดการเปลี่ยนแผ่นกรอง:{" "}
                                <span className="font-semibold">
                                  {surveyNotes.filter_change_other}
                                </span>
                              </p>
                            )}
                            <p>
                              ประวัติการสูบบุหรี่:{" "}
                              <span className="font-semibold">
                                {surveyNotes.smoking_status || "-"}
                              </span>
                            </p>
                            {surveyNotes.smoking_duration && (
                              <p>
                                ระยะเวลาการสูบ:{" "}
                                <span className="font-semibold">
                                  {surveyNotes.smoking_duration}
                                </span>
                              </p>
                            )}
                            <p>
                              บุคคลในบ้านสูบบุหรี่:{" "}
                              <span className="font-semibold">
                                {surveyNotes.family_smoking || "-"}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                {/* Tab 3: ข้อมูลระหว่างการทดลอง */}
                {detailTab === "during" && (
                  <div className="space-y-5 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList className="size-4 text-emerald-500" />
                        บันทึกและผลสัมฤทธิ์จากการทดลอง
                      </h4>
                      <Button
                        size="xs"
                        variant="outline"
                        className="text-xs h-7 gap-1 font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer"
                        onClick={() => {
                          const id = selectedFolderSubject.id;
                          setSelectedFolderSubject(null);
                          navigate({
                            to: "/admin/section-record",
                            search: { addForSubject: id },
                          });
                        }}
                      >
                        <Plus className="size-3.5" /> เพิ่มนัดหมาย / เพิ่มรอบ
                      </Button>
                    </div>
                    {!Array.isArray(selectedFolderSubject.lab_sessions) ||
                    selectedFolderSubject.lab_sessions.length === 0 ? (
                      <div className="text-center py-8 border rounded-xl text-xs text-muted-foreground bg-muted/10 border-dashed space-y-3">
                        <p>ไม่มีประวัติคิวงานการทดลองของอาสาสมัครท่านนี้</p>
                        <Button
                          size="sm"
                          className="text-xs font-semibold gap-1.5"
                          onClick={() => {
                            const id = selectedFolderSubject.id;
                            setSelectedFolderSubject(null);
                            navigate({
                              to: "/admin/section-record",
                              search: { addForSubject: id },
                            });
                          }}
                        >
                          <Calendar className="size-3.5" /> นัดหมายการทดลองรอบที่ 1
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {selectedFolderSubject.lab_sessions.map((ls: any) => {
                          const parseRoundData = (sec: any) => {
                            if (!sec) return {};
                            try {
                              const parsed = typeof sec === "string" ? JSON.parse(sec) : sec;
                              return parsed && typeof parsed === "object" ? parsed : {};
                            } catch (e) {
                              return {};
                            }
                          };
                          const rounds = [
                            { name: "ช่วงที่ 1", data: parseRoundData(ls.section1) },
                            { name: "ช่วงที่ 2", data: parseRoundData(ls.section2) },
                            { name: "ช่วงที่ 3", data: parseRoundData(ls.section3) },
                            { name: "ช่วงที่ 4", data: parseRoundData(ls.section4) },
                          ];

                          return (
                            <div
                              key={ls.id}
                              className="border rounded-xl p-4 bg-muted/10 space-y-3"
                            >
                              <div className="flex items-center justify-between text-xs border-b pb-2">
                                <div className="flex items-center gap-2">
                                  <Calendar className="size-3.5 text-muted-foreground" />
                                  <span className="font-semibold">
                                    {formatDateSafe(ls.scheduled_at, { dateStyle: "long" })}
                                  </span>
                                  <span className="text-muted-foreground">
                                    (
                                    {formatTimeSafe(ls.scheduled_at, {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}{" "}
                                    น.)
                                  </span>
                                </div>
                                {ls.status === "completed" ? (
                                  <Badge
                                    variant="outline"
                                    className="w-24 justify-center text-[10px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200/30 dark:bg-emerald-950/40 dark:text-emerald-400"
                                  >
                                    เสร็จสิ้น
                                  </Badge>
                                ) : ls.status === "in_progress" ? (
                                  <Badge
                                    variant="outline"
                                    className="w-24 justify-center text-[10px] font-bold bg-[#EBE8FC] text-[#9580D4] border-[#EBE8FC]/20 dark:bg-purple-950/40 dark:text-purple-300"
                                  >
                                    กำลังทดลอง
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="w-24 justify-center text-[10px] font-bold bg-secondary text-secondary-foreground border-secondary-foreground/20"
                                  >
                                    รอนัดหมาย
                                  </Badge>
                                )}
                              </div>

                              {/* Precheck display */}
                              {Boolean(ls.pre_check) &&
                                (() => {
                                  let pc: any = {};
                                  try {
                                    pc =
                                      typeof ls.pre_check === "string"
                                        ? JSON.parse(ls.pre_check)
                                        : ls.pre_check || {};
                                  } catch (e) {
                                    pc = {};
                                  }
                                  if (!pc || typeof pc !== "object") pc = {};

                                  return (
                                    <div className="text-[11px] bg-amber-500/5 border border-amber-500/10 rounded p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                                      <p>
                                        นอนหลับ:{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            if (pc.sleep_duration === "less_6h")
                                              return "น้อยกว่า 6 ชม.";
                                            if (pc.sleep_duration === "6_8h")
                                              return "ประมาณ 6-8 ชม.";
                                            if (pc.sleep_duration === "more_8h")
                                              return "มากกว่า 8 ชม.";
                                            return pc.sleep_6_8h
                                              ? "ประมาณ 6-8 ชม."
                                              : "น้อยกว่า 6 ชม.";
                                          })()}
                                        </span>
                                      </p>
                                      <p>
                                        มีไข้/ไม่สบาย:{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            if (pc.sick_today === "yes") return "มี";
                                            if (pc.sick_today === "no") return "ไม่มี";
                                            return pc.physio_condition
                                              ? "มี (หรือมีประจำเดือน)"
                                              : "ไม่มี";
                                          })()}
                                        </span>
                                      </p>
                                      {(pc.period_today ||
                                        selectedFolderSubject?.gender === "female") && (
                                        <p>
                                          มีประจำเดือน:{" "}
                                          <span className="font-semibold">
                                            {(() => {
                                              if (pc.period_today === "yes") return "ใช่";
                                              if (pc.period_today === "no") return "ไม่ใช่";
                                              return pc.physio_condition
                                                ? "ใช่ (หรือมีไข้)"
                                                : "ไม่ใช่";
                                            })()}
                                          </span>
                                        </p>
                                      )}
                                      <p>
                                        คาเฟอีน (24 ชม.):{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            if (pc.caffeine_use === "yes") return "ดื่ม";
                                            if (pc.caffeine_use === "no") return "ไม่ได้ดื่ม";
                                            return pc.caffeine_24h ? "ดื่ม/บริโภค" : "ไม่ได้ดื่ม";
                                          })()}
                                        </span>
                                      </p>
                                      <p>
                                        แอลกอฮอล์ (24 ชม.):{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            if (pc.alcohol_use === "yes") return "ดื่ม";
                                            if (pc.alcohol_use === "no") return "ไม่ได้ดื่ม";
                                            return pc.caffeine_24h ? "ดื่ม/บริโภค" : "ไม่ได้ดื่ม";
                                          })()}
                                        </span>
                                      </p>
                                      <p>
                                        สูบบุหรี่ (24 ชม.):{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            if (pc.smoking_use === "yes") return "สูบ";
                                            if (pc.smoking_use === "no") return "ไม่ได้สูบ";
                                            return pc.smoking_24h ? "สูบ" : "ไม่ได้สูบ";
                                          })()}
                                        </span>
                                      </p>
                                      <p>
                                        ทานยา (24 ชม.):{" "}
                                        <span className="font-semibold">
                                          {(() => {
                                            const isMeds =
                                              pc.meds_use === "yes" ||
                                              (!pc.meds_use && pc.take_meds);
                                            return isMeds
                                              ? `ทาน (${pc.meds_details || "-"})`
                                              : "ไม่ได้ทาน";
                                          })()}
                                        </span>
                                      </p>
                                      {(() => {
                                        const allergySyms = parseAllergySymptoms(
                                          pc.allergy_symptoms,
                                        );
                                        if (allergySyms === "-") return null;
                                        return (
                                          <p className="col-span-2">
                                            อาการภูมิแพ้วันนี้:{" "}
                                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                                              {allergySyms}
                                            </span>
                                          </p>
                                        );
                                      })()}
                                      {(() => {
                                        if (!pc.allergy_duration) return null;
                                        return (
                                          <p className="col-span-2">
                                            ระยะเวลาอาการภูมิแพ้วันนี้:{" "}
                                            <span className="font-semibold">
                                              {pc.allergy_duration === "less_1h"
                                                ? "น้อยกว่า 1 ชม./วัน"
                                                : pc.allergy_duration === "more_1h"
                                                  ? "1 ชม. หรือมากกว่า/วัน"
                                                  : pc.allergy_duration}
                                            </span>
                                          </p>
                                        );
                                      })()}
                                      {(() => {
                                        const asthmaSyms = parseAsthmaSymptoms(pc.asthma_symptoms);
                                        if (asthmaSyms === "-") return null;
                                        return (
                                          <p className="col-span-2">
                                            อาการหอบหืดวันนี้:{" "}
                                            <span className="font-semibold text-rose-700 dark:text-rose-400">
                                              {asthmaSyms}
                                            </span>
                                          </p>
                                        );
                                      })()}
                                      {pc.other_issues && (
                                        <p className="col-span-2">
                                          บันทึกเพิ่มเติม:{" "}
                                          <span className="font-semibold">{pc.other_issues}</span>
                                        </p>
                                      )}
                                    </div>
                                  );
                                })()}

                              {/* Round Ratings */}
                              {(ls.status === "completed" || ls.status === "in_progress") && (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                  {rounds.map((rnd, i) => {
                                    const comfort = (rnd.data as any)?.comfort_rating ?? "-";
                                    const rawSymps = (rnd.data as any)?.symptoms;
                                    const symps = Array.isArray(rawSymps) ? rawSymps : [];
                                    const otherSymp = (rnd.data as any)?.other_symptoms ?? "";

                                    return (
                                      <div
                                        key={i}
                                        className="bg-muted/30 p-2 rounded-lg border text-[11px]"
                                      >
                                        <p className="font-bold text-muted-foreground text-[10px] uppercase">
                                          {rnd.name}
                                        </p>
                                        <p className="mt-0.5">
                                          ความสบาย:{" "}
                                          <span className="font-semibold text-primary">
                                            {comfort}/5
                                          </span>
                                        </p>
                                        <p className="mt-0.5 leading-tight">
                                          อาการ:{" "}
                                          <span className="text-[10px] text-muted-foreground">
                                            {symps.length > 0 ? symps.join(", ") : "ไม่มี"}
                                          </span>
                                        </p>
                                        {otherSymp && (
                                          <p className="mt-0.5 leading-tight text-[10px] italic text-muted-foreground">
                                            อื่นๆ: {otherSymp}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Session Notes */}
                              {ls.notes && (
                                <div className="text-[11px] bg-muted/40 p-2.5 rounded border border-border/40">
                                  <span className="font-bold text-muted-foreground">
                                    บันทึกเพิ่มเติมจากห้องปฏิบัติการ:
                                  </span>
                                  <p className="mt-0.5 leading-relaxed italic text-muted-foreground">
                                    {ls.notes}
                                  </p>
                                </div>
                              )}

                              {/* Post Evaluation feedback */}
                              {ls.post_eval &&
                                (() => {
                                  try {
                                    const pe =
                                      typeof ls.post_eval === "string"
                                        ? JSON.parse(ls.post_eval)
                                        : ls.post_eval;
                                    if (!pe || typeof pe !== "object") return null;
                                    if (!pe.convenience && !pe.overall_satisfaction) return null;
                                    return (
                                      <div className="text-[11px] bg-emerald-500/5 dark:bg-emerald-950/10 border border-emerald-500/10 dark:border-emerald-900/30 rounded p-3 space-y-2">
                                        <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                          <Heart className="size-3.5" /> ผลประเมินหลังการทดลอง
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-medium">
                                          <div>
                                            ความสะดวกสบาย:{" "}
                                            <span className="font-bold text-primary">
                                              {pe.convenience ?? "-"} / 5
                                            </span>
                                          </div>
                                          <div>
                                            ความเข้าใจขั้นตอน:{" "}
                                            <span className="font-bold text-primary">
                                              {pe.understanding ?? "-"} / 5
                                            </span>
                                          </div>
                                          <div>
                                            ความเหมาะสมเวลา:{" "}
                                            <span className="font-bold text-primary">
                                              {pe.duration_appropriateness ?? "-"} / 5
                                            </span>
                                          </div>
                                          <div>
                                            ความปลอดภัย:{" "}
                                            <span className="font-bold text-primary">
                                              {pe.safety_feeling ?? "-"} / 5
                                            </span>
                                          </div>
                                          <div>
                                            ความพึงพอใจโดยรวม:{" "}
                                            <span className="font-bold text-primary">
                                              {pe.overall_satisfaction ?? "-"} / 5
                                            </span>
                                          </div>
                                        </div>
                                        {pe.suggestions && (
                                          <div className="mt-1 border-t border-emerald-500/10 pt-1 text-muted-foreground">
                                            <span className="font-bold">ข้อเสนอแนะเพิ่มเติม:</span>{" "}
                                            {pe.suggestions}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  } catch (e) {
                                    return null;
                                  }
                                })()}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 bg-muted/30 border-t flex justify-start">
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-8 text-xs font-semibold"
                  onClick={() => {
                    if (
                      confirm(
                        `ต้องการลบแฟ้มประวัติของ "${selectedFolderSubject.first_name} ${selectedFolderSubject.last_name}" ใช่หรือไม่?`,
                      )
                    ) {
                      removeSubject.mutate(selectedFolderSubject.id);
                      setSelectedFolderSubject(null);
                    }
                  }}
                >
                  <Trash2 className="size-3.5 mr-1.5" /> ลบแฟ้มประวัติ
                </Button>
              </div>
            </SafeDialogContent>
          </DialogContent>
        </Dialog>
      )}

      {selectedFolderSubject && (
        <Dialog open={folderSurveyDialogOpen} onOpenChange={setFolderSurveyDialogOpen}>
          <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
            <DialogHeader className="shrink-0 pb-2 border-b">
              <DialogTitle className="flex items-center gap-2 text-base">
                <FileText className="size-5 text-emerald-600" />
                แก้ไขแบบสำรวจสิ่งแวดล้อมและสุขภาพเพิ่มเติม
              </DialogTitle>

              <DialogDescription className="text-xs">
                อาสาสมัคร:{" "}
                <span className="font-semibold text-foreground">
                  {selectedFolderSubject.first_name} {selectedFolderSubject.last_name}
                </span>{" "}
                ({selectedFolderSubject.subject_code || "รอยืนยันรหัส"})
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label>ที่อยู่ปัจจุบัน</Label>
                  <Input
                    value={currentAddress}
                    onChange={(e) => setCurrentAddress(e.target.value)}
                    placeholder="เช่น หอพัก ชั้น 4 ไม่มีหน้าต่าง"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ภูมิลำเนาเดิม</Label>
                  <Input
                    value={hometownAddress}
                    onChange={(e) => setHometownAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ตรงกับที่อยู่ภูมิลำเนาเดิมหรือไม่</Label>
                  <Select value={hometownMatch} onValueChange={setHometownMatch}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">ใช่</SelectItem>
                      <SelectItem value="no">ไม่ใช่</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>ระยะเวลาพำนักในปัจจุบัน</Label>
                  <Input
                    value={residenceDuration}
                    onChange={(e) => setResidenceDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>การเปิดหน้าต่างรับลม</Label>
                  <Input
                    value={windowFrequency}
                    onChange={(e) => setWindowFrequency(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>การใช้งานเครื่องปรับอากาศ</Label>
                  <Select value={acFrequency} onValueChange={setAcFrequency}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="everyday">ทุกวัน</SelectItem>
                      <SelectItem value="sometimes">เป็นบางวัน</SelectItem>
                      <SelectItem value="never">ไม่เคย</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>การใช้งานเครื่องฟอกอากาศ</Label>
                  <Select value={airPurifierUse} onValueChange={setAirPurifierUse}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">ใช้</SelectItem>
                      <SelectItem value="no">ไม่ใช้</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {airPurifierUse === "yes" && (
                  <div className="space-y-1.5 col-span-2">
                    <Label>ชั่วโมงเปิดเครื่องฟอกอากาศ</Label>
                    <Input
                      value={airPurifierHours}
                      onChange={(e) => setAirPurifierHours(e.target.value)}
                      placeholder="เช่น 8 ชม./วัน"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>การเปลี่ยนแผ่นกรองอากาศ</Label>
                  <Select value={filterChangeFrequency} onValueChange={setFilterChangeFrequency}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ไม่เคยเปลี่ยน">ไม่เคยเปลี่ยน</SelectItem>
                      <SelectItem value="ทุก 3-6 เดือน">ทุก 3-6 เดือน</SelectItem>
                      <SelectItem value="ทุก 6-12 เดือน">ทุก 6-12 เดือน</SelectItem>
                      <SelectItem value="มากกว่า 1 ปี">มากกว่า 1 ปี</SelectItem>
                      <SelectItem value="อื่นๆ">อื่นๆ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {filterChangeFrequency === "อื่นๆ" && (
                  <div className="space-y-1.5 col-span-2">
                    <Label>รายละเอียดการเปลี่ยนแผ่นกรองเพิ่มเติม</Label>
                    <Input
                      value={filterChangeOther}
                      onChange={(e) => setFilterChangeOther(e.target.value)}
                      placeholder="ระบุรายละเอียด"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>ประวัติการสูบบุหรี่</Label>
                  <Select value={smokingStatus} onValueChange={setSmokingStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="never">ไม่เคยสูบ</SelectItem>
                      <SelectItem value="former">เคยสูบ (เลิกแล้ว)</SelectItem>
                      <SelectItem value="current">สูบประจำ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {smokingStatus && smokingStatus !== "never" && (
                  <div className="space-y-1.5">
                    <Label>ระยะเวลาการสูบ</Label>
                    <Input
                      value={smokingDuration}
                      onChange={(e) => setSmokingDuration(e.target.value)}
                      placeholder="เช่น 2 ปี"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>บุคคลในบ้านสูบบุหรี่</Label>
                  <Select value={familySmoking} onValueChange={setFamilySmoking}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="มี">มี</SelectItem>
                      <SelectItem value="ไม่มี">ไม่มี</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2 mt-2 pt-3 border-t">
                  <Label className="text-rose-600 dark:text-rose-400 font-bold">
                    ประวัติโรคหัวใจ/หลอดเลือด/ระบบประสาท
                  </Label>
                  <Select
                    value={medicalDiagnosisRespiratory}
                    onValueChange={setMedicalDiagnosisRespiratory}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">มี</SelectItem>
                      <SelectItem value="no">ไม่มี</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {medicalDiagnosisRespiratory === "yes" && (
                  <div className="space-y-1.5 col-span-2">
                    <Label>รายละเอียดโรคประจำตัว</Label>
                    <Textarea
                      value={medicalDiagnosisDetails}
                      onChange={(e) => setMedicalDiagnosisDetails(e.target.value)}
                      className="h-16 text-xs"
                      placeholder="โปรดระบุรายละเอียดโรค"
                    />
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="pt-3 border-t shrink-0 flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setFolderSurveyDialogOpen(false)}>
                ยกเลิก
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={saveFolderSurvey.isPending}
                onClick={() => saveFolderSurvey.mutate()}
              >
                {saveFolderSurvey.isPending ? "กำลังบันทึก..." : "บันทึกแบบสำรวจ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Personal Info Dialog from Subject Folder */}
      {selectedFolderSubject && (
        <Dialog open={folderPersonalDialogOpen} onOpenChange={setFolderPersonalDialogOpen}>
          <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
            <DialogHeader className="shrink-0 pb-2 border-b">
              <DialogTitle className="flex items-center gap-2 text-base">
                <User className="size-5 text-primary" />
                แก้ไขข้อมูลส่วนตัวอาสาสมัคร
              </DialogTitle>
              <DialogDescription className="text-xs">
                อาสาสมัคร:{" "}
                <span className="font-semibold text-foreground">
                  {selectedFolderSubject.first_name} {selectedFolderSubject.last_name}
                </span>{" "}
                ({selectedFolderSubject.subject_code || "รอยืนยันรหัส"})
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>คำนำหน้า</Label>
                  <Select value={title} onValueChange={setTitle}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือกคำนำหน้า" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="นาย">นาย</SelectItem>
                      <SelectItem value="นาง">นาง</SelectItem>
                      <SelectItem value="นางสาว">นางสาว</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>ชื่อเล่น</Label>
                  <Input value={nickname} onChange={(e) => setNickname(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>ชื่อจริง</Label>
                  <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>นามสกุล</Label>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>เพศ</Label>
                  <Select value={gender} onValueChange={(v: any) => setGender(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">ชาย</SelectItem>
                      <SelectItem value="female">หญิง</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>อายุ (ปี)</Label>
                  <Input type="number" value={age} onChange={(e) => setAge(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>น้ำหนัก (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ส่วนสูง (cm)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>เบอร์โทรศัพท์</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>ช่องทางติดต่อสำรอง (Line / FB / IG)</Label>
                  <Input
                    value={contactChannel}
                    onChange={(e) => setContactChannel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ประเภทอาสาสมัคร</Label>
                  <Select value={subjectType} onValueChange={setSubjectType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="external">บุคคลภายนอก</SelectItem>
                      <SelectItem value="internal">บุคลากร/นิสิตภายใน</SelectItem>
                      <SelectItem value="reserve">อาสาสมัครสำรอง (Reserve)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>รหัสอาสาสมัคร</Label>
                  <Input
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    placeholder="เช่น S-001"
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>ที่อยู่ปัจจุบัน</Label>
                  <Input
                    value={currentAddress}
                    onChange={(e) => setCurrentAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>หมายเหตุเกณฑ์ BMI</Label>
                  <Input value={bmiNotes} onChange={(e) => setBmiNotes(e.target.value)} />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t shrink-0 flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setFolderPersonalDialogOpen(false)}>
                ยกเลิก
              </Button>
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={saveFolderPersonal.isPending}
                onClick={() => saveFolderPersonal.mutate()}
              >
                {saveFolderPersonal.isPending ? "กำลังบันทึก..." : "บันทึกข้อมูลส่วนตัว"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Bank Info Dialog from Subject Folder */}
      {selectedFolderSubject && (
        <Dialog open={folderBankDialogOpen} onOpenChange={setFolderBankDialogOpen}>
          <DialogContent className="max-w-md max-h-[85vh] flex flex-col p-6 overflow-hidden">
            <DialogHeader className="shrink-0 pb-2 border-b">
              <DialogTitle className="flex items-center gap-2 text-base">
                <CreditCard className="size-5 text-sky-500" />
                แก้ไขข้อมูลการโอนเงินค่าตอบแทน
              </DialogTitle>
              <DialogDescription className="text-xs">
                อาสาสมัคร:{" "}
                <span className="font-semibold text-foreground">
                  {selectedFolderSubject.first_name} {selectedFolderSubject.last_name}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-4 text-xs">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>ชื่อธนาคาร</Label>
                  <Input
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="เช่น กสิกรไทย, ไทยพาณิชย์"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>เลขที่บัญชีธนาคาร</Label>
                  <Input
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    placeholder="เช่น 123-4-56789-0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ชื่อบัญชีธนาคาร</Label>
                  <Input
                    value={bankAccountName}
                    onChange={(e) => setBankAccountName(e.target.value)}
                    placeholder="ชื่อ-นามสกุล เจ้าของบัญชี"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>เบอร์พร้อมเพย์ (PromptPay)</Label>
                  <Input
                    value={promptpayNumber}
                    onChange={(e) => setPromptpayNumber(e.target.value)}
                    placeholder="เบอร์โทรศัพท์ หรือเลขบัตรประชาชน"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t shrink-0 flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setFolderBankDialogOpen(false)}>
                ยกเลิก
              </Button>
              <Button
                size="sm"
                className="bg-sky-600 hover:bg-sky-700 text-white"
                disabled={saveFolderBank.isPending}
                onClick={() => saveFolderBank.mutate()}
              >
                {saveFolderBank.isPending ? "กำลังบันทึก..." : "บันทึกข้อมูลการโอนเงิน"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Initial Health History Dialog from Subject Folder */}
      {selectedFolderSubject && (
        <Dialog open={folderHealthDialogOpen} onOpenChange={setFolderHealthDialogOpen}>
          <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
            <DialogHeader className="shrink-0 pb-2 border-b">
              <DialogTitle className="flex items-center gap-2 text-base">
                <FileText className="size-5 text-primary" />
                แก้ไขประวัติสุขภาพเบื้องต้น
              </DialogTitle>
              <DialogDescription className="text-xs">
                อาสาสมัคร:{" "}
                <span className="font-semibold text-foreground">
                  {selectedFolderSubject.first_name} {selectedFolderSubject.last_name}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label>กลุ่มโรคภูมิแพ้</Label>
                  <Select value={allergyGroup} onValueChange={(v: any) => setAllergyGroup(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="allergic">กลุ่มภูมิแพ้</SelectItem>
                      <SelectItem value="non_allergic">ไม่ใช่ภูมิแพ้</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {allergyGroup === "allergic" && (
                  <>
                    <div className="space-y-1.5 col-span-2">
                      <Label>ได้รับการวินิจฉัยจากแพทย์หรือไม่</Label>
                      <Select value={allergyDiagnosed} onValueChange={setAllergyDiagnosed}>
                        <SelectTrigger>
                          <SelectValue placeholder="เลือก" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">ใช่</SelectItem>
                          <SelectItem value="no">ไม่ใช่</SelectItem>
                          <SelectItem value="unsure">ไม่แน่ใจ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5 col-span-2">
                      <Label className="mb-1 block text-xs font-medium">
                        อาการเมื่อสัมผัสฝุ่น (เลือกได้หลายข้อ)
                      </Label>
                      <div className="grid grid-cols-2 gap-2">
                        {ALLERGY_SYMPTOMS.map((s) => {
                          const exists = allergySymptoms.includes(s);
                          return (
                            <label
                              key={s}
                              className="flex items-center gap-2 rounded-md border bg-background p-2 cursor-pointer hover:bg-accent/50"
                            >
                              <Checkbox
                                checked={exists}
                                onCheckedChange={() => {
                                  setAllergySymptoms(
                                    exists
                                      ? allergySymptoms.filter((x) => x !== s)
                                      : [...allergySymptoms, s],
                                  );
                                }}
                              />
                              <span className="text-xs">{s}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>ความบ่อยของอาการ</Label>
                      <Select value={symptomFrequency} onValueChange={setSymptomFrequency}>
                        <SelectTrigger>
                          <SelectValue placeholder="เลือก" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">ไม่มี</SelectItem>
                          <SelectItem value="rare">นาน ๆ ครั้ง</SelectItem>
                          <SelectItem value="weekly">สัปดาห์ละครั้ง</SelectItem>
                          <SelectItem value="daily">เกือบทุกวัน</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5 col-span-2">
                      <Label>ผลกระทบของอาการต่อการดำเนินชีวิต</Label>
                      <Textarea
                        value={lifeImpact}
                        onChange={(e) => setLifeImpact(e.target.value)}
                        rows={2}
                        className="text-xs"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-2">
                      <Label>ประวัติการใช้ยาแก้แพ้</Label>
                      <Textarea
                        value={antihistamineUse}
                        onChange={(e) => setAntihistamineUse(e.target.value)}
                        rows={2}
                        className="text-xs"
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5 col-span-2 mt-2 pt-3 border-t">
                  <Label>โรคระบบทางเดินหายใจอื่น (เช่น หอบหืด)</Label>
                  <Textarea
                    value={respiratoryDisease}
                    onChange={(e) => setRespiratoryDisease(e.target.value)}
                    rows={2}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>พฤติกรรมสูบบุหรี่</Label>
                  <Select value={smoking} onValueChange={setSmoking}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="never">ไม่เคยสูบ</SelectItem>
                      <SelectItem value="former">เคยสูบ (เลิกแล้ว)</SelectItem>
                      <SelectItem value="current">สูบประจำ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t shrink-0 flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setFolderHealthDialogOpen(false)}>
                ยกเลิก
              </Button>
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={saveFolderHealth.isPending}
                onClick={() => saveFolderHealth.mutate()}
              >
                {saveFolderHealth.isPending ? "กำลังบันทึก..." : "บันทึกประวัติสุขภาพ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {editingVital && (
        <Dialog open={!!editingVital} onOpenChange={(o) => !o && setEditingVital(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>แก้ไขบันทึกสัญญาณชีพ</DialogTitle>
              <DialogDescription>
                ปรับเปลี่ยนข้อมูลสัญญาณชีพสำหรับรอบการทดลองของอาสาสมัครท่านนี้
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 py-3">
              <div className="col-span-2">
                <Label>ครั้งที่ตรวจ (Visit / Session Number)</Label>
                <Input
                  type="number"
                  placeholder="เช่น 1, 2, 3 (เว้นว่างไว้เพื่อรันอัตโนมัติตามเวลา)"
                  value={vVisitNum}
                  onChange={(e) => setVVisitNum(e.target.value)}
                />
              </div>
              <div>
                <Label>น้ำหนัก (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={vW}
                  onChange={(e) => setVW(e.target.value)}
                />
              </div>
              <div>
                <Label>ส่วนสูง (cm)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={vH}
                  onChange={(e) => setVH(e.target.value)}
                />
              </div>
              <div>
                <Label>ความดัน Systolic (mmHg)</Label>
                <Input type="number" value={vSys} onChange={(e) => setVSys(e.target.value)} />
              </div>
              <div>
                <Label>ความดัน Diastolic (mmHg)</Label>
                <Input type="number" value={vDia} onChange={(e) => setVDia(e.target.value)} />
              </div>
              <div className="col-span-2">
                <Label>ชีพจร Heart Rate (bpm)</Label>
                <Input type="number" value={vHr} onChange={(e) => setVHr(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingVital(null)}>
                ยกเลิก
              </Button>
              <Button onClick={() => updateVitalMutation.mutate()}>บันทึกการแก้ไข</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {vitalsFor && <VitalsDialog subject={vitalsFor} onClose={() => setVitalsFor(null)} />}

      <Dialog
        open={subjectFormOpen || !!editingSubject}
        onOpenChange={(o) => {
          if (!o) {
            setSubjectFormOpen(false);
            setEditingSubject(null);
            resetForm();
          }
        }}
      >
        <DialogContent className="max-w-xl h-[90vh] md:h-auto md:max-h-[85vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="shrink-0 pb-2 border-b">
            <DialogTitle>{editingSubject ? "แก้ไขข้อมูลอาสาสมัคร" : "เพิ่มอาสาสมัคร"}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 py-1 min-h-0">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 col-span-2">
                <Label>Subject ID (รหัสผู้เข้าร่วม เช่น S01 - S38)</Label>
                <Input
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  placeholder="เช่น S01"
                />
              </div>
              <div className="col-span-2 grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="md:col-span-1 space-y-1.5">
                  <Label>คำนำหน้า</Label>
                  <Select value={title} onValueChange={(v) => setTitle(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="นาย">นาย</SelectItem>
                      <SelectItem value="นาง">นาง</SelectItem>
                      <SelectItem value="นางสาว">นางสาว</SelectItem>
                      <SelectItem value="อื่น ๆ">อื่น ๆ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>ชื่อจริง *</Label>
                  <Input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="เช่น สมชาย"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>นามสกุล *</Label>
                  <Input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="เช่น ใจดี"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>ชื่อเล่น</Label>
                <Input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="เช่น ชาย"
                />
              </div>
              <div className="space-y-1.5">
                <Label>เบอร์โทรศัพท์</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 0891234567"
                />
              </div>
              <div className="space-y-1.5">
                <Label>ช่องทางติดต่อสำรอง (FB/IG/Line)</Label>
                <Input
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                  placeholder="เช่น Line: somchai_line"
                />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label className="mb-2 block">ช่วงเวลาที่สะดวก (เลือกได้หลายข้อ)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_TIMES.map((t) => {
                    const exists = availableTimes.includes(t.value);
                    return (
                      <label
                        key={t.value}
                        className="flex items-center gap-2 rounded-md border bg-background p-2.5 cursor-pointer hover:bg-accent/50"
                      >
                        <Checkbox
                          checked={exists}
                          onCheckedChange={() => {
                            setAvailableTimes(
                              exists
                                ? availableTimes.filter((x) => x !== t.value)
                                : [...availableTimes, t.value],
                            );
                          }}
                        />
                        <span className="text-sm">{t.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>เพศ *</Label>
                <Select value={gender} onValueChange={(v: any) => setGender(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกเพศ" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">ชาย</SelectItem>
                    <SelectItem value="female">หญิง</SelectItem>
                    <SelectItem value="other">อื่นๆ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>วันเกิด (ค.ศ.)</Label>
                <Input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>อายุ (ปี) *</Label>
                <Input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="เช่น 25"
                />
              </div>
              <div className="space-y-1.5">
                <Label>น้ำหนัก (kg) *</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="เช่น 65.4"
                />
              </div>
              <div className="space-y-1.5">
                <Label>ส่วนสูง (cm) *</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="เช่น 175"
                />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>หมายเหตุเกณฑ์ BMI</Label>
                <Textarea
                  value={bmiNotes}
                  onChange={(e) => setBmiNotes(e.target.value)}
                  placeholder="ระบุข้อควรระวังหรือหมายเหตุเกี่ยวกับ BMI อาสาสมัคร"
                  className="h-16"
                />
              </div>
              <div className="space-y-1.5">
                <Label>กลุ่มภูมิแพ้ *</Label>
                <Select value={allergyGroup} onValueChange={(v: any) => setAllergyGroup(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="non_allergic">ไม่ใช่กลุ่มภูมิแพ้ (Non-Allergic)</SelectItem>
                    <SelectItem value="allergic">กลุ่มภูมิแพ้ (Allergic)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>ประเภทอาสาสมัคร *</Label>
                <Select value={subjectType} onValueChange={(v: any) => setSubjectType(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกประเภท" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">ภายใน (Internal)</SelectItem>
                    <SelectItem value="external">ภายนอก (External)</SelectItem>
                    <SelectItem value="reserve">สำรอง (Reserve)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* แบบสำรวจสุขภาพเบื้องต้น */}
              <div className="col-span-2 border-t pt-4 mt-2 space-y-4">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 border-b pb-1.5">
                  📋 ประวัติสุขภาพและแบบสำรวจสิ่งแวดล้อม (เพิ่มเติม)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-2">
                    <Label>โรคทางเดินหายใจอื่น (เช่น หอบหืด / หอบ)</Label>
                    <Textarea
                      value={respiratoryDisease}
                      onChange={(e) => setRespiratoryDisease(e.target.value)}
                      placeholder="เช่น มีอาการหอบเมื่อออกกำลังกายหนัก, ไม่มี"
                      className="h-16"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>การสูบบุหรี่</Label>
                    <Select value={smoking} onValueChange={(v) => setSmoking(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="never">ไม่สูบ</SelectItem>
                        <SelectItem value="former">เคยสูบ</SelectItem>
                        <SelectItem value="current">สูบประจำ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div></div>

                  {allergyGroup === "allergic" && (
                    <div className="col-span-2 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-900/30 rounded-xl p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <h5 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                        🏥 ข้อมูลประวัติภูมิแพ้ฝุ่นละออง
                      </h5>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5 col-span-2">
                          <Label>ได้รับการวินิจฉัยจากแพทย์หรือไม่</Label>
                          <Select
                            value={allergyDiagnosed}
                            onValueChange={(v) => setAllergyDiagnosed(v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="เลือก" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="yes">ใช่</SelectItem>
                              <SelectItem value="no">ไม่ใช่</SelectItem>
                              <SelectItem value="unsure">ไม่แน่ใจ</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5 col-span-2">
                          <Label className="mb-2 block text-xs font-medium text-slate-700 dark:text-slate-300">
                            อาการเมื่อสัมผัสฝุ่น (เลือกได้หลายข้อ)
                          </Label>
                          <div className="grid grid-cols-2 gap-2">
                            {ALLERGY_SYMPTOMS.map((s) => {
                              const exists = allergySymptoms.includes(s);
                              return (
                                <label
                                  key={s}
                                  className="flex items-center gap-2 rounded-md border bg-background p-2.5 cursor-pointer hover:bg-accent/50"
                                >
                                  <Checkbox
                                    checked={exists}
                                    onCheckedChange={() => {
                                      setAllergySymptoms(
                                        exists
                                          ? allergySymptoms.filter((x) => x !== s)
                                          : [...allergySymptoms, s],
                                      );
                                    }}
                                  />
                                  <span className="text-sm">{s}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label>ความบ่อยของอาการ</Label>
                          <Select
                            value={symptomFrequency}
                            onValueChange={(v) => setSymptomFrequency(v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="เลือก" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">ไม่มี</SelectItem>
                              <SelectItem value="rare">นาน ๆ ครั้ง</SelectItem>
                              <SelectItem value="weekly">สัปดาห์ละครั้ง</SelectItem>
                              <SelectItem value="daily">เกือบทุกวัน</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5 col-span-2">
                          <Label>ผลกระทบของอาการต่อการดำเนินชีวิต</Label>
                          <Textarea
                            value={lifeImpact}
                            onChange={(e) => setLifeImpact(e.target.value)}
                            placeholder="อธิบายผลกระทบของอาการต่อการดำเนินชีวิต..."
                            rows={3}
                          />
                        </div>

                        <div className="space-y-1.5 col-span-2">
                          <Label>ประวัติการใช้ยาแก้แพ้</Label>
                          <Textarea
                            value={antihistamineUse}
                            onChange={(e) => setAntihistamineUse(e.target.value)}
                            placeholder="ระบุประเภทและความถี่ในการกินยาแก้แพ้..."
                            rows={2}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* แบบสำรวจสิ่งแวดล้อมและสุขภาพเพิ่มเติม */}
              <div className="col-span-2 border-t pt-4 mt-2 space-y-4">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 border-b pb-1.5">
                  🏡 แบบสำรวจสิ่งแวดล้อมและสุขภาพเพิ่มเติม
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-2">
                    <Label>ที่อยู่ปัจจุบัน</Label>
                    <Input
                      value={currentAddress}
                      onChange={(e) => setCurrentAddress(e.target.value)}
                      placeholder="อธิบายลักษณะที่พักอาศัย เช่น หอพัก ชั้น 4 ไม่มีหน้าต่าง"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>ภูมิลำเนาเดิม</Label>
                    <Input
                      value={hometownAddress}
                      onChange={(e) => setHometownAddress(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>ตรงกับที่อยู่ภูมิลำเนาเดิมหรือไม่</Label>
                    <Select value={hometownMatch} onValueChange={setHometownMatch}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">ใช่</SelectItem>
                        <SelectItem value="no">ไม่ใช่</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>ระยะเวลาพำนักในปัจจุบัน</Label>
                    <Input
                      value={residenceDuration}
                      onChange={(e) => setResidenceDuration(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>การเปิดหน้าต่างรับลม</Label>
                    <Input
                      value={windowFrequency}
                      onChange={(e) => setWindowFrequency(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>การใช้งานเครื่องปรับอากาศ</Label>
                    <Select value={acFrequency} onValueChange={setAcFrequency}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="everyday">ทุกวัน</SelectItem>
                        <SelectItem value="sometimes">เป็นบางวัน</SelectItem>
                        <SelectItem value="never">ไม่เคย</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>การใช้งานเครื่องฟอกอากาศ</Label>
                    <Select value={airPurifierUse} onValueChange={setAirPurifierUse}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">ใช้</SelectItem>
                        <SelectItem value="no">ไม่ใช้</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {airPurifierUse === "yes" && (
                    <div className="space-y-1.5">
                      <Label>ชั่วโมงเปิดเครื่องฟอกอากาศ</Label>
                      <Input
                        value={airPurifierHours}
                        onChange={(e) => setAirPurifierHours(e.target.value)}
                        placeholder="เช่น 8 ชม./วัน"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>การเปลี่ยนแผ่นกรองอากาศ</Label>
                    <Select value={filterChangeFrequency} onValueChange={setFilterChangeFrequency}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ไม่เคยเปลี่ยน">ไม่เคยเปลี่ยน</SelectItem>
                        <SelectItem value="ทุก 3-6 เดือน">ทุก 3-6 เดือน</SelectItem>
                        <SelectItem value="ทุก 6-12 เดือน">ทุก 6-12 เดือน</SelectItem>
                        <SelectItem value="มากกว่า 1 ปี">มากกว่า 1 ปี</SelectItem>
                        <SelectItem value="อื่นๆ">อื่นๆ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {filterChangeFrequency === "อื่นๆ" && (
                    <div className="space-y-1.5 col-span-2">
                      <Label>รายละเอียดการเปลี่ยนแผ่นกรองเพิ่มเติม</Label>
                      <Input
                        value={filterChangeOther}
                        onChange={(e) => setFilterChangeOther(e.target.value)}
                        placeholder="ระบุรายละเอียด"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>ระยะเวลาการสูบบุหรี่</Label>
                    <Input
                      value={smokingDuration}
                      onChange={(e) => setSmokingDuration(e.target.value)}
                      placeholder="เช่น 2 ปี"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>บุคคลในบ้านสูบบุหรี่</Label>
                    <Select value={familySmoking} onValueChange={setFamilySmoking}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="มี">มี</SelectItem>
                        <SelectItem value="ไม่มี">ไม่มี</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 col-span-2 mt-4 pt-4 border-t">
                    <Label className="text-rose-600 dark:text-rose-400 font-bold">
                      ประวัติโรคหัวใจ/หลอดเลือด/ระบบประสาท
                    </Label>
                    <Select
                      value={medicalDiagnosisRespiratory}
                      onValueChange={setMedicalDiagnosisRespiratory}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="เลือก" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">มี</SelectItem>
                        <SelectItem value="no">ไม่มี</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {medicalDiagnosisRespiratory === "yes" && (
                    <div className="space-y-1.5 col-span-2">
                      <Label>รายละเอียดโรคประจำตัว</Label>
                      <Textarea
                        value={medicalDiagnosisDetails}
                        onChange={(e) => setMedicalDiagnosisDetails(e.target.value)}
                        className="h-16"
                        placeholder="โปรดระบุรายละเอียดโรค"
                      />
                    </div>
                  )}
                </div>
              </div>

              {subjectType === "external" && (
                <div className="col-span-2 border-t pt-4 mt-2 space-y-4">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    💳 ช่องทางการโอนเงินค่าตอบแทน (เฉพาะอาสาสมัครภายนอก)
                  </h4>
                  <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-1.5">
                      <Label>ชื่อธนาคาร</Label>
                      <Input
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="เช่น กสิกรไทย, ไทยพาณิชย์"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>เลขที่บัญชีธนาคาร</Label>
                      <Input
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        placeholder="เช่น 123-4-56789-0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>ชื่อบัญชีธนาคาร</Label>
                      <Input
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value)}
                        placeholder="เช่น นายสมชาย ใจดี"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>เบอร์พร้อมเพย์ (PromptPay)</Label>
                      <Input
                        value={promptpayNumber}
                        onChange={(e) => setPromptpayNumber(e.target.value)}
                        placeholder="เบอร์โทรศัพท์ หรือเลขบัตรประชาชน"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="mt-4 pt-2 border-t shrink-0">
            <Button
              variant="ghost"
              onClick={() => {
                setSubjectFormOpen(false);
                setEditingSubject(null);
                resetForm();
              }}
            >
              ยกเลิก
            </Button>
            <Button
              onClick={() => {
                if (
                  !firstName ||
                  !lastName ||
                  !gender ||
                  !age ||
                  !weightKg ||
                  !heightCm ||
                  !allergyGroup
                ) {
                  toast.warning("โปรดกรอกข้อมูลสำคัญที่มีเครื่องหมาย * ให้ครบถ้วน");
                  return;
                }
                if (editingSubject) {
                  updateSubject.mutate(editingSubject.id);
                } else {
                  addSubject.mutate();
                }
              }}
              disabled={addSubject.isPending || updateSubject.isPending}
            >
              บันทึก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: อนุมัติผู้สมัครอาสาสมัครวิจัย */}
      <Dialog
        open={approveOpen}
        onOpenChange={(o) => {
          if (!o) {
            setApproveOpen(false);
            setApproveSubject(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>อนุมัติผู้สมัครเป็นอาสาสมัครวิจัย</DialogTitle>
            <DialogDescription>
              โปรดระบุรหัสผู้เข้าร่วมและประเภทเพื่อเปลี่ยนสถานะของ {approveSubject?.first_name}{" "}
              {approveSubject?.last_name} เป็นอาสาสมัครจริง
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Subject ID (รหัสผู้เข้าร่วม) *</Label>
              <Input
                value={approveCode}
                onChange={(e) => setApproveCode(e.target.value)}
                placeholder="เช่น S05"
              />
            </div>
            <div className="space-y-1.5">
              <Label>ประเภทอาสาสมัคร *</Label>
              <Select value={approveType} onValueChange={setApproveType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">
                    ภายใน (Internal - เช่น นักศึกษาวลัยลักษณ์)
                  </SelectItem>
                  <SelectItem value="external">ภายนอก (External - บุคคลภายนอก)</SelectItem>
                  <SelectItem value="reserve">สำรอง (Reserve - อาสาสมัครสำรอง)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button
              variant="ghost"
              onClick={() => {
                setApproveOpen(false);
                setApproveSubject(null);
              }}
            >
              ยกเลิก
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => {
                if (!approveCode.trim()) {
                  toast.warning("โปรดระบุรหัสผู้เข้าร่วม");
                  return;
                }
                approveSubjectMutation.mutate({
                  id: approveSubject.id,
                  subjectCode: approveCode,
                  subjectType: approveType,
                });
              }}
              disabled={approveSubjectMutation.isPending}
            >
              {approveSubjectMutation.isPending && (
                <Loader2 className="size-4 animate-spin mr-1.5" />
              )}
              ยืนยันการอนุมัติ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: เป้าหมายโควตา (Quota Targets Summary) */}
      <Dialog open={quotaOpen} onOpenChange={setQuotaOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="size-5 text-primary" />
              สรุปและตั้งค่าโควตาอาสาสมัคร
            </DialogTitle>
            <DialogDescription>
              จำนวนเป้าหมายอาสาสมัครที่ต้องการเก็บข้อมูล แยกตามเพศ ค่าดัชนีมวลกาย (BMI)
              และสถานะภูมิแพ้
            </DialogDescription>
          </DialogHeader>

          {/* Overview Progress */}
          <div className="bg-muted/30 p-4 rounded-xl border space-y-2 mt-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-muted-foreground">อัตราการเก็บข้อมูลสำเร็จ (ภาพรวม)</span>
              <span className="text-primary tabular-nums font-bold">
                {quotaRows.reduce((a, r) => a + (r.current_count ?? 0), 0)} /{" "}
                {quotaRows.reduce((a, r) => a + (r.target_count ?? 0), 0)} คน
              </span>
            </div>
            <Progress
              value={
                quotaRows.reduce((a, r) => a + (r.target_count ?? 0), 0)
                  ? (quotaRows.reduce((a, r) => a + (r.current_count ?? 0), 0) /
                      quotaRows.reduce((a, r) => a + (r.target_count ?? 0), 0)) *
                    100
                  : 0
              }
              className="h-2"
            />
          </div>

          {/* Donut Chart Drilldown Area */}
          {(() => {
            const maleCurrent = quotaRows
              .filter((r) => r.gender === "male")
              .reduce((sum, r) => sum + (r.current_count ?? 0), 0);
            const maleTarget = quotaRows
              .filter((r) => r.gender === "male")
              .reduce((sum, r) => sum + (r.target_count ?? 0), 0);
            const maleRemaining = Math.max(0, maleTarget - maleCurrent);

            const femaleCurrent = quotaRows
              .filter((r) => r.gender === "female")
              .reduce((sum, r) => sum + (r.current_count ?? 0), 0);
            const femaleTarget = quotaRows
              .filter((r) => r.gender === "female")
              .reduce((sum, r) => sum + (r.target_count ?? 0), 0);
            const femaleRemaining = Math.max(0, femaleTarget - femaleCurrent);

            const level1Data = [
              {
                name: "ชาย (มีแล้ว)",
                value: maleCurrent,
                gender: "male",
                type: "filled",
                color: "#93c5fd", // Light Blue
              },
              {
                name: "ชาย (ขาดอยู่)",
                value: maleRemaining,
                gender: "male",
                type: "remaining",
                color: "#e2e8f0",
              },
              {
                name: "หญิง (มีแล้ว)",
                value: femaleCurrent,
                gender: "female",
                type: "filled",
                color: "#fbcfe8", // Light Pink
              },
              {
                name: "หญิง (ขาดอยู่)",
                value: femaleRemaining,
                gender: "female",
                type: "remaining",
                color: "#f1f5f9",
              },
            ];

            const allergicCurrent = quotaRows
              .filter((r) => r.gender === selectedGender && r.allergy_group === "allergic")
              .reduce((sum, r) => sum + (r.current_count ?? 0), 0);
            const allergicTarget = quotaRows
              .filter((r) => r.gender === selectedGender && r.allergy_group === "allergic")
              .reduce((sum, r) => sum + (r.target_count ?? 0), 0);
            const allergicRemaining = Math.max(0, allergicTarget - allergicCurrent);

            const nonAllergicCurrent = quotaRows
              .filter((r) => r.gender === selectedGender && r.allergy_group === "non_allergic")
              .reduce((sum, r) => sum + (r.current_count ?? 0), 0);
            const nonAllergicTarget = quotaRows
              .filter((r) => r.gender === selectedGender && r.allergy_group === "non_allergic")
              .reduce((sum, r) => sum + (r.target_count ?? 0), 0);
            const nonAllergicRemaining = Math.max(0, nonAllergicTarget - nonAllergicCurrent);

            const level2Data = [
              {
                name: "มีภูมิแพ้ (มีแล้ว)",
                value: allergicCurrent,
                allergyGroup: "allergic",
                type: "filled",
                color: selectedGender === "female" ? "#fbcfe8" : "#93c5fd",
              },
              {
                name: "มีภูมิแพ้ (ขาดอยู่)",
                value: allergicRemaining,
                allergyGroup: "allergic",
                type: "remaining",
                color: "#e2e8f0",
              },
              {
                name: "ไม่มีภูมิแพ้ (มีแล้ว)",
                value: nonAllergicCurrent,
                allergyGroup: "non_allergic",
                type: "filled",
                color: selectedGender === "female" ? "#f472b6" : "#60a5fa",
              },
              {
                name: "ไม่มีภูมิแพ้ (ขาดอยู่)",
                value: nonAllergicRemaining,
                allergyGroup: "non_allergic",
                type: "remaining",
                color: "#f1f5f9",
              },
            ];

            const bmiCats = ["underweight", "normal", "overweight"];
            const bmiLabels: Record<string, string> = {
              underweight: "น้ำหนักน้อย",
              normal: "น้ำหนักปกติ",
              overweight: "น้ำหนักเกิน",
            };
            const bmiColors: Record<string, string> = {
              underweight: selectedGender === "female" ? "#fdf2f8" : "#f0f9ff",
              normal: selectedGender === "female" ? "#fbcfe8" : "#93c5fd",
              overweight: selectedGender === "female" ? "#f472b6" : "#60a5fa",
            };
            const bmiRemainingColors: Record<string, string> = {
              underweight: "#e2e8f0",
              normal: "#f1f5f9",
              overweight: "#cbd5e1",
            };

            const level3Data = bmiCats.flatMap((cat) => {
              const row = quotaRows.find(
                (r) =>
                  r.gender === selectedGender &&
                  r.allergy_group === selectedAllergy &&
                  r.bmi_category === cat,
              );
              const current = row ? (row.current_count ?? 0) : 0;
              const target = row ? (row.target_count ?? 0) : 0;
              const remaining = Math.max(0, target - current);

              return [
                {
                  name: `${bmiLabels[cat]} (มีแล้ว)`,
                  value: current,
                  bmiCategory: cat,
                  type: "filled",
                  color: bmiColors[cat],
                },
                {
                  name: `${bmiLabels[cat]} (ขาดอยู่)`,
                  value: remaining,
                  bmiCategory: cat,
                  type: "remaining",
                  color: bmiRemainingColors[cat],
                },
              ];
            });

            const activeChartData = (() => {
              if (drillDownLevel === "gender") return level1Data;
              if (drillDownLevel === "allergy") return level2Data;
              return level3Data;
            })();

            const activeTotalTarget = activeChartData.reduce((acc, item) => acc + item.value, 0);
            const activeTotalCurrent = activeChartData.reduce(
              (acc, item) => acc + (item.type === "filled" ? item.value : 0),
              0,
            );

            const CustomTooltip = ({ active, payload }: any) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-background border p-3 rounded-xl shadow-md text-xs space-y-1 z-50">
                    <p className="font-bold text-foreground">{data.name}</p>
                    <p className="text-muted-foreground">
                      จำนวน:{" "}
                      <span className="font-bold text-foreground tabular-nums">
                        {data.value} คน
                      </span>
                    </p>
                    {data.type === "filled" ? (
                      <p className="text-emerald-500 font-semibold text-[10px]">
                        เก็บครบแล้วในกลุ่มนี้
                      </p>
                    ) : (
                      <p className="text-amber-500 font-semibold text-[10px]">
                        ยังขาดอยู่ตามเป้าหมาย
                      </p>
                    )}
                    {drillDownLevel !== "bmi" && (
                      <p className="text-[10px] text-primary italic mt-1 font-medium flex items-center gap-1">
                        <Info className="size-3 text-primary shrink-0" />{" "}
                        คลิกเพื่อเจาะลึกข้อมูลกลุ่มย่อย
                      </p>
                    )}
                  </div>
                );
              }
              return null;
            };

            return (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-muted/10 p-5 rounded-xl border border-border/60 mt-4 animate-in fade-in duration-300">
                <div className="md:col-span-6 flex flex-col items-center justify-center relative min-h-[220px]">
                  <div className="w-full h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={activeChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={95}
                          paddingAngle={2}
                          onClick={(entry) => {
                            if (drillDownLevel === "gender") {
                              setSelectedGender(entry.gender);
                              setDrillDownLevel("allergy");
                            } else if (drillDownLevel === "allergy") {
                              setSelectedAllergy(entry.allergyGroup);
                              setDrillDownLevel("bmi");
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                        >
                          {activeChartData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.color}
                              className="transition-all duration-200 hover:opacity-85"
                            />
                          ))}
                        </Pie>
                        <ChartTooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      {drillDownLevel === "gender"
                        ? "ภาพรวม"
                        : drillDownLevel === "allergy"
                          ? "ระดับเพศ"
                          : "ระดับกลุ่มย่อย"}
                    </span>
                    <span className="text-2xl font-black text-primary tabular-nums mt-0.5">
                      {activeTotalCurrent} / {activeTotalTarget}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      คน (
                      {activeTotalTarget > 0
                        ? Math.round((activeTotalCurrent / activeTotalTarget) * 100)
                        : 0}
                      %)
                    </span>
                  </div>
                </div>

                <div className="md:col-span-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="size-3.5 text-primary" /> แผนภาพการบรรลุโควตา
                        (เป้าหมาย)
                      </h4>
                      {drillDownLevel !== "gender" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 text-[10px] px-2"
                          onClick={() => {
                            if (drillDownLevel === "bmi") {
                              setDrillDownLevel("allergy");
                              setSelectedAllergy(null);
                            } else if (drillDownLevel === "allergy") {
                              setDrillDownLevel("gender");
                              setSelectedGender(null);
                            }
                          }}
                        >
                          ย้อนกลับ
                        </Button>
                      )}
                    </div>

                    {/* Breadcrumbs */}
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground flex-wrap bg-muted/40 px-3 py-1.5 rounded-lg border">
                      <span
                        className={cn(
                          "cursor-pointer hover:text-primary transition-colors font-semibold",
                          drillDownLevel === "gender" && "text-primary font-bold",
                        )}
                        onClick={() => {
                          setDrillDownLevel("gender");
                          setSelectedGender(null);
                          setSelectedAllergy(null);
                        }}
                      >
                        ภาพรวมทั้งหมด
                      </span>
                      {selectedGender && (
                        <>
                          <span>&gt;</span>
                          <span
                            className={cn(
                              "cursor-pointer hover:text-primary transition-colors font-semibold",
                              drillDownLevel === "allergy" && "text-primary font-bold",
                            )}
                            onClick={() => {
                              setDrillDownLevel("allergy");
                              setSelectedAllergy(null);
                            }}
                          >
                            เพศ: {selectedGender === "male" ? "ชาย" : "หญิง"}
                          </span>
                        </>
                      )}
                      {selectedAllergy && (
                        <>
                          <span>&gt;</span>
                          <span className="text-primary font-bold">
                            {selectedAllergy === "allergic" ? "มีภูมิแพ้" : "ไม่มีภูมิแพ้"} (BMI)
                          </span>
                        </>
                      )}
                    </div>

                    {/* Legend */}
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {activeChartData.map((item, index) => {
                        const pct =
                          activeTotalTarget > 0
                            ? Math.round((item.value / activeTotalTarget) * 100)
                            : 0;
                        return (
                          <div
                            key={index}
                            className="flex items-center justify-between text-[11px] py-1 border-b border-border/40 last:border-0"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="size-2.5 rounded-full border border-black/5"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="font-semibold text-muted-foreground">
                                {item.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 font-semibold text-foreground">
                              <span className="tabular-nums">{item.value} คน</span>
                              <span className="text-muted-foreground tabular-nums text-[10px]">
                                ({pct}%)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-[10px] text-muted-foreground leading-normal flex items-start gap-1">
                    <Info className="size-3.5 text-primary shrink-0 mt-0.5" />
                    <span>
                      <strong>คำแนะนำการใช้งาน:</strong> นำเมาส์ไปวางเหนือวงกราฟเพื่อดูรายละเอียด
                      หรือคลิกบนส่วนโค้งของเพศ/ภูมิแพ้เพื่อเจาะลึกดูโควตากลุ่มย่อย
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Quota Table */}
          <div className="border rounded-lg overflow-hidden mt-4">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="text-xs font-bold py-3 text-center sm:text-left">
                    เพศ
                  </TableHead>
                  <TableHead className="text-xs font-bold py-3 text-center sm:text-left">
                    กลุ่มน้ำหนัก (BMI)
                  </TableHead>
                  <TableHead className="text-xs font-bold py-3 text-center sm:text-left">
                    กลุ่มโรคภูมิแพ้
                  </TableHead>
                  <TableHead className="text-xs font-bold py-3 text-center">ปัจจุบัน</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-center">ขาดอีก</TableHead>
                  <TableHead className="text-xs font-bold py-3 text-center w-28">
                    เป้าหมาย
                  </TableHead>
                  <TableHead className="py-3 w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotaRows.map((r) => {
                  const key = `${r.gender}-${r.bmi_category}-${r.allergy_group}`;
                  const currentTarget = quotaDraft[key] ?? r.target_count ?? 0;

                  // Translate groups to readable Thai
                  const genderTh =
                    r.gender === "male" ? "ชาย" : r.gender === "female" ? "หญิง" : "อื่นๆ";
                  const bmiTh =
                    r.bmi_category === "normal"
                      ? "น้ำหนักปกติ"
                      : r.bmi_category === "overweight"
                        ? "น้ำหนักเกิน"
                        : "น้ำหนักต่ำกว่าเกณฑ์";
                  const allergyTh =
                    r.allergy_group === "allergic" ? "กลุ่มภูมิแพ้" : "ไม่ใช่ภูมิแพ้";

                  const missingCount = Math.max(0, (r.target_count ?? 0) - (r.current_count ?? 0));

                  return (
                    <TableRow key={key} className="hover:bg-muted/20">
                      <TableCell className="py-2.5 font-medium text-xs text-center sm:text-left">
                        {genderTh}
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-center sm:text-left">
                        {bmiTh}
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-center sm:text-left">
                        <Badge
                          variant={r.allergy_group === "allergic" ? "secondary" : "outline"}
                          className="text-[10px] py-0 px-2 font-normal"
                        >
                          {allergyTh}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-2.5 text-center text-xs tabular-nums font-bold text-foreground">
                        {r.current_count} คน
                      </TableCell>
                      <TableCell className="py-2.5 text-center text-xs tabular-nums font-bold">
                        {missingCount > 0 ? (
                          <span className="text-rose-500">ขาดอีก {missingCount} คน</span>
                        ) : (
                          <span className="text-emerald-500">ครบแล้ว</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2.5">
                        <Input
                          type="number"
                          min={0}
                          className="h-8 text-xs font-mono text-center"
                          value={currentTarget}
                          onChange={(e) =>
                            setQuotaDraft({ ...quotaDraft, [key]: Number(e.target.value) })
                          }
                        />
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs text-primary hover:text-primary-foreground hover:bg-primary font-semibold"
                          onClick={() =>
                            updateQuota.mutate({
                              gender: r.gender!,
                              bmi_category: r.bmi_category!,
                              allergy_group: r.allergy_group!,
                              target_count: currentTarget,
                            })
                          }
                          disabled={updateQuota.isPending}
                        >
                          บันทึก
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {quotaRows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center py-6 text-xs text-muted-foreground"
                    >
                      ไม่พบข้อมูลโควตา
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Reserve Subjects Summary Card */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mt-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-amber-500 text-white font-bold text-[10px] px-2 h-5">
                  สำรอง
                </Badge>
                <h4 className="text-xs font-bold text-foreground">
                  อาสาสมัครสำรอง (Reserve Subjects)
                </h4>
              </div>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {
                  rows.filter(
                    (r: any) =>
                      r.subject_type === "reserve" &&
                      (r.status === "approved" || r.status === "completed"),
                  ).length
                }{" "}
                คน
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              * รายชื่ออาสาสมัครสำรอง จะไม่ถูกนำไปนับรวมในเกณฑ์โควตาหลัก (สามารถมีจำนวนเกินได้)
              และสามารถปรับเปลี่ยนประเภทกลับมาเป็นซับเจคจริง (ภายใน/ภายนอก)
              ได้ตลอดเวลาเมื่อโควตาหลักว่าง
            </p>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="ghost" onClick={() => setQuotaOpen(false)}>
              ปิดหน้าต่าง
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: เชื่อมต่อ Google Sheets */}
      <Dialog open={googleSheetOpen} onOpenChange={setGoogleSheetOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-5 text-green-600" />
              เชื่อมต่อฐานข้อมูล Google Sheets
            </DialogTitle>
            <DialogDescription className="text-xs">
              ส่งออกและประสานข้อมูล (Sync)
              อาสาสมัครทุกคนพร้อมรายละเอียดและข้อมูลทั้งหมดไปยังตารางกูเกิลชีทของคุณผ่าน Google Apps
              Script
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-2 text-xs">
            <div className="space-y-1.5">
              <Label className="text-xs">Google Sheets Web App URL *</Label>
              <Input
                type="url"
                value={googleSheetUrl}
                onChange={(e) => setGoogleSheetUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="font-mono text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                ลิงก์ Web App URL ที่ได้จากการ Deploy Apps Script บน Google Sheets ของคุณ
              </p>
            </div>

            <div className="rounded-xl border border-muted p-4 bg-muted/20 space-y-3">
              <button
                type="button"
                onClick={() => setGuideOpen(!guideOpen)}
                className="w-full flex items-center justify-between text-left font-bold text-foreground text-xs hover:text-primary transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <ClipboardList className="size-4 text-primary" />
                  ขั้นตอนการติดตั้งบน Google Sheets และเขียน Apps Script:
                </span>
                {guideOpen ? (
                  <ChevronDown className="size-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground" />
                )}
              </button>
              {guideOpen && (
                <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-muted-foreground leading-relaxed animate-in fade-in slide-in-from-top-1 duration-200">
                  <li>
                    เปิดไฟล์ <strong>Google Sheets</strong> ของคุณขึ้นมา
                  </li>
                  <li>
                    ไปที่แถบเมนู <strong>ส่วนขยาย (Extensions)</strong> &gt; เลือก{" "}
                    <strong>Apps Script</strong>
                  </li>
                  <li>ลบโค้ดเดิมทั้งหมดออก แล้ววางโค้ดสคริปต์ด้านล่างนี้ลงไป</li>
                  <li>
                    กดปุ่ม <strong>บันทึก (Save)</strong>
                  </li>
                  <li>
                    กดปุ่ม <strong>การใช้งานได้จริง (Deploy)</strong> &gt; เลือก{" "}
                    <strong>การใช้การทดสอบใหม่ (New deployment)</strong>
                  </li>
                  <li>
                    เลือกประเภทเป็น <strong>เว็บแอป (Web app)</strong>
                    <ul className="list-disc pl-4 mt-0.5 text-[10px]">
                      <li>คำอธิบาย (Description): ตั้งตามต้องการ</li>
                      <li>
                        ผู้เข้าถึงเว็บแอป (Who has access): เลือกเป็น{" "}
                        <strong>ทุกคน (Anyone)</strong> *จำเป็น
                      </li>
                    </ul>
                  </li>
                  <li>
                    กด <strong>Deploy</strong> จากนั้นคัดลอก{" "}
                    <strong>URL เว็บแอป (Web app URL)</strong> มาวางด้านบน
                  </li>
                </ol>
              )}
            </div>

            <div className="rounded-xl border border-blue-500/10 p-3.5 bg-blue-50/5 text-[11px] text-muted-foreground space-y-1.5">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <Code2 className="size-4 text-blue-500" /> โค้ด Apps Script สำหรับคัดลอก (Google
                Apps Script Code):
              </span>
              <textarea
                readOnly
                onClick={(e) => {
                  (e.target as HTMLTextAreaElement).select();
                  navigator.clipboard.writeText((e.target as HTMLTextAreaElement).value);
                  toast.success("คัดลอกโค้ดสคริปต์ไปยังคลิปบอร์ดแล้ว");
                }}
                className="w-full h-32 p-2 font-mono text-[9px] bg-muted/60 text-foreground border rounded-lg focus:outline-none resize-none cursor-pointer"
                value={APPS_SCRIPT_TEMPLATE}
              />
              <p className="text-[9px] text-muted-foreground text-center">
                💡 คลิกในกรอบด้านบนเพื่อคัดลอกโค้ดสคริปต์ได้ทันที
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setGoogleSheetOpen(false)} className="text-xs">
              ยกเลิก
            </Button>
            <Button
              onClick={() => handleSyncGoogleSheet(googleSheetUrl)}
              disabled={syncingSheet}
              className="gap-1.5 text-xs bg-green-600 hover:bg-green-700 text-white font-semibold cursor-pointer"
            >
              {syncingSheet ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> กำลังซิงค์...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="size-4" /> บันทึกและส่งข้อมูล (Sync Data)
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
  > = {
    pending: { label: "รอพิจารณา", variant: "outline" },
    approved: { label: "อนุมัติแล้ว", variant: "default" },
    rejected: { label: "ปฏิเสธ", variant: "destructive" },
    completed: { label: "เสร็จสิ้น", variant: "secondary" },
  };
  const m = map[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

function VitalsDialog({
  subject,
  onClose,
}: {
  subject: { id: string; name: string };
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [hr, setHr] = useState("");
  const [bodyAge, setBodyAge] = useState("");
  const [bodyFatPct, setBodyFatPct] = useState("");
  const [bodyFatKg, setBodyFatKg] = useState("");
  const [musclePct, setMusclePct] = useState("");
  const [muscleKg, setMuscleKg] = useState("");
  const [fatFreeMassKg, setFatFreeMassKg] = useState("");
  const [boneMassKg, setBoneMassKg] = useState("");
  const [bmr, setBmr] = useState("");
  const [bodyWaterPct, setBodyWaterPct] = useState("");
  const [protein, setProtein] = useState("");
  const [skeletalMuscleKg, setSkeletalMuscleKg] = useState("");
  const [visceralFatIndex, setVisceralFatIndex] = useState("");
  const [bodyCompNotes, setBodyCompNotes] = useState("");

  const { data: existing = [] } = useQuery({
    queryKey: ["vitals", subject.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("vitals")
        .select("*")
        .eq("subject_id", subject.id)
        .order("recorded_at", { ascending: false });
      return data ?? [];
    },
  });

  useEffect(() => {
    if (existing.length > 0) {
      const v = [...existing].reverse().reduce((acc: any, curr: any) => {
        const merged = { ...acc };
        for (const key in curr) {
          if (curr[key] !== null && curr[key] !== undefined && curr[key] !== "") {
            merged[key] = curr[key];
          }
        }
        return merged;
      }, {});
      setW(v.weight_kg ? String(v.weight_kg) : "");
      setH(v.height_cm ? String(v.height_cm) : "");
      setSys(v.bp_systolic ? String(v.bp_systolic) : "");
      setDia(v.bp_diastolic ? String(v.bp_diastolic) : "");
      setHr(v.heart_rate ? String(v.heart_rate) : "");
      setBodyAge(v.body_age ? String(v.body_age) : "");
      setBodyFatPct(v.body_fat_pct ? String(v.body_fat_pct) : "");
      setBodyFatKg(v.body_fat_kg ? String(v.body_fat_kg) : "");
      setMusclePct(v.muscle_pct ? String(v.muscle_pct) : "");
      setMuscleKg(v.muscle_kg ? String(v.muscle_kg) : "");
      setFatFreeMassKg(v.fat_free_mass_kg ? String(v.fat_free_mass_kg) : "");
      setBoneMassKg(v.bone_mass_kg ? String(v.bone_mass_kg) : "");
      setBmr(v.bmr ? String(v.bmr) : "");
      setBodyWaterPct(v.body_water_pct ? String(v.body_water_pct) : "");
      setProtein(v.protein ? String(v.protein) : "");
      setSkeletalMuscleKg(v.skeletal_muscle_kg ? String(v.skeletal_muscle_kg) : "");
      setVisceralFatIndex(v.visceral_fat_index ? String(v.visceral_fat_index) : "");
      setBodyCompNotes(v.body_comp_notes || "");
    }
  }, [existing]);

  const add = useMutation({
    mutationFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const payload = {
        subject_id: subject.id,
        weight_kg: w ? Number(w) : null,
        height_cm: h ? Number(h) : null,
        bp_systolic: sys ? Number(sys) : null,
        bp_diastolic: dia ? Number(dia) : null,
        heart_rate: hr ? Number(hr) : null,
        body_age: bodyAge ? Number(bodyAge) : null,
        body_fat_pct: bodyFatPct ? Number(bodyFatPct) : null,
        body_fat_kg: bodyFatKg ? Number(bodyFatKg) : null,
        muscle_pct: musclePct ? Number(musclePct) : null,
        muscle_kg: muscleKg ? Number(muscleKg) : null,
        fat_free_mass_kg: fatFreeMassKg ? Number(fatFreeMassKg) : null,
        bone_mass_kg: boneMassKg ? Number(boneMassKg) : null,
        bmr: bmr ? Number(bmr) : null,
        body_water_pct: bodyWaterPct ? Number(bodyWaterPct) : null,
        protein: protein ? Number(protein) : null,
        skeletal_muscle_kg: skeletalMuscleKg ? Number(skeletalMuscleKg) : null,
        visceral_fat_index: visceralFatIndex ? Number(visceralFatIndex) : null,
        body_comp_notes: bodyCompNotes || null,
        recorded_by: user?.id,
      };

      if (existing.length > 0) {
        const { error } = await supabase
          .from("vitals")
          .update(payload as any)
          .eq("id", existing[0].id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("vitals").insert(payload as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("บันทึกสัญญาณชีพแล้ว");
      qc.invalidateQueries({ queryKey: ["vitals", subject.id] });
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      setW("");
      setH("");
      setSys("");
      setDia("");
      setHr("");
      setBodyAge("");
      setBodyFatPct("");
      setBodyFatKg("");
      setMusclePct("");
      setMuscleKg("");
      setFatFreeMassKg("");
      setBoneMassKg("");
      setBmr("");
      setBodyWaterPct("");
      setProtein("");
      setSkeletalMuscleKg("");
      setVisceralFatIndex("");
      setBodyCompNotes("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>สัญญาณชีพ & องค์ประกอบร่างกาย — {subject.name}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-4">
          {/* Section 1: สัญญาณชีพหลัก */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              🏥 สัญญาณชีพหลัก (Basic Vitals)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <Label>น้ำหนัก (kg)</Label>
                <Input type="number" step="0.1" value={w} onChange={(e) => setW(e.target.value)} />
              </div>
              <div>
                <Label>ส่วนสูง (cm)</Label>
                <Input type="number" step="0.1" value={h} onChange={(e) => setH(e.target.value)} />
              </div>
              <div>
                <Label>ความดัน Systolic</Label>
                <Input type="number" value={sys} onChange={(e) => setSys(e.target.value)} />
              </div>
              <div>
                <Label>ความดัน Diastolic</Label>
                <Input type="number" value={dia} onChange={(e) => setDia(e.target.value)} />
              </div>
              <div>
                <Label>ชีพจร (bpm)</Label>
                <Input type="number" value={hr} onChange={(e) => setHr(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Section 2: ดัชนีองค์ประกอบร่างกาย */}
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              📊 องค์ประกอบร่างกาย (Body Composition)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <Label>อายุร่างกาย (ปี)</Label>
                <Input type="number" value={bodyAge} onChange={(e) => setBodyAge(e.target.value)} />
              </div>
              <div>
                <Label>% ไขมันในร่างกาย (BF%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={bodyFatPct}
                  onChange={(e) => setBodyFatPct(e.target.value)}
                />
              </div>
              <div>
                <Label>ไขมันในร่างกาย (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={bodyFatKg}
                  onChange={(e) => setBodyFatKg(e.target.value)}
                />
              </div>
              <div>
                <Label>% มวลกล้ามเนื้อ</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={musclePct}
                  onChange={(e) => setMusclePct(e.target.value)}
                />
              </div>
              <div>
                <Label>มวลกล้ามเนื้อ (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={muscleKg}
                  onChange={(e) => setMuscleKg(e.target.value)}
                />
              </div>
              <div>
                <Label>มวลโดยรวมไม่รวมไขมัน (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={fatFreeMassKg}
                  onChange={(e) => setFatFreeMassKg(e.target.value)}
                />
              </div>
              <div>
                <Label>มวลกระดูก (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={boneMassKg}
                  onChange={(e) => setBoneMassKg(e.target.value)}
                />
              </div>
              <div>
                <Label>อัตราการเผาผลาญ (BMR)</Label>
                <Input type="number" value={bmr} onChange={(e) => setBmr(e.target.value)} />
              </div>
              <div>
                <Label>น้ำในร่างกาย (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={bodyWaterPct}
                  onChange={(e) => setBodyWaterPct(e.target.value)}
                />
              </div>
              <div>
                <Label>โปรตีน</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                />
              </div>
              <div>
                <Label>กล้ามเนื้อลาย (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={skeletalMuscleKg}
                  onChange={(e) => setSkeletalMuscleKg(e.target.value)}
                />
              </div>
              <div>
                <Label>ดัชนีไขมันช่องท้อง (VFI)</Label>
                <Input
                  type="number"
                  value={visceralFatIndex}
                  onChange={(e) => setVisceralFatIndex(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section 3: หมายเหตุ */}
          <div className="space-y-1.5 border-t pt-4">
            <Label>หมายเหตุองค์ประกอบร่างกาย</Label>
            <Textarea
              value={bodyCompNotes}
              onChange={(e) => setBodyCompNotes(e.target.value)}
              placeholder="กรอกรายละเอียดเพิ่มเติมจากการวัดองค์ประกอบร่างกาย"
              className="h-16 resize-none"
            />
          </div>
        </div>

        <div className="text-xs text-muted-foreground">ประวัติการบันทึกครั้งล่าสุด</div>
        <div className="max-h-32 overflow-auto text-sm border rounded-md">
          {existing.length === 0 && <div className="p-3 text-muted-foreground">ยังไม่มีข้อมูล</div>}
          {existing.map((v) => (
            <div
              key={v.id}
              className="px-3 py-2 border-b last:border-0 flex justify-between items-center text-xs"
            >
              <span>
                W {v.weight_kg ?? "-"} kg / H {v.height_cm ?? "-"} cm / BP {v.bp_systolic ?? "-"}/
                {v.bp_diastolic ?? "-"} / HR {v.heart_rate ?? "-"} / BMR {v.bmr ?? "-"}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {new Date(v.recorded_at).toLocaleString("th-TH")}
              </span>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            ปิด
          </Button>
          <Button onClick={() => add.mutate()} disabled={add.isPending}>
            บันทึก
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
