import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Search,
  ClipboardList,
  Calendar as CalendarIcon,
  FileText,
  CheckCircle2,
  Trash2,
  User,
  Phone,
  Mail,
  FolderOpen,
  ChevronRight,
  ArrowRight,
  Clock,
  Play,
  Heart,
  Activity,
  Check,
  Pencil,
  X,
  Plus,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ExperimentWizardDialog } from "@/components/ExperimentWizardDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { th } from "date-fns/locale";

// Helper to parse "YYYY-MM-DD" local string to a local Date object
const parseLocalDate = (dateStr: string): Date | undefined => {
  if (!dateStr) return undefined;
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
};

// Helper to format a local Date object to "YYYY-MM-DD" local string
const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

import { Calendar as CalendarUI } from "@/components/ui/calendar";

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

export const Route = createFileRoute("/_authenticated/admin/section-record")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      addForSubject: typeof search.addForSubject === "string" ? search.addForSubject : undefined,
    };
  },
  component: SectionRecordPage,
});

function Stepper({ status }: { status: string }) {
  const steps = [
    {
      label: "รอเริ่มการทดลอง",
      active: status === "scheduled",
      done: status === "in_progress" || status === "completed",
    },
    { label: "กำลังบันทึกข้อมูล", active: status === "in_progress", done: status === "completed" },
    { label: "สิ้นสุดการทดลอง", active: false, done: status === "completed" },
    { label: "บันทึกข้อมูลแล้ว", active: false, done: status === "completed" },
  ];

  return (
    <div className="space-y-4 bg-slate-50/15 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs">
      <h4 className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest border-b pb-1.5 mb-3">
        สถานะการทดลอง
      </h4>
      <div className="relative pl-6 border-l-2 border-slate-200 dark:border-slate-800 space-y-5 text-xs">
        {steps.map((s, idx) => (
          <div key={idx} className="relative flex items-center justify-between">
            {/* Circle on line */}
            <span
              className={cn(
                "absolute -left-[31px] size-4 rounded-full border-2 flex items-center justify-center transition-all bg-background duration-300",
                s.done
                  ? "border-primary bg-primary text-primary-foreground"
                  : s.active
                    ? "border-primary bg-accent/40 text-primary dark:bg-purple-950/20"
                    : "border-slate-300 dark:border-slate-700 bg-background",
              )}
            >
              {s.done && <Check className="size-2.5 font-bold" />}
              {s.active && <span className="size-1.5 rounded-full bg-primary animate-pulse" />}
            </span>
            <span
              className={cn(
                "font-semibold transition-colors duration-200",
                s.done
                  ? "text-primary dark:text-purple-300"
                  : s.active
                    ? "text-primary font-bold"
                    : "text-muted-foreground font-medium",
              )}
            >
              {s.label}
            </span>
            {s.active && (
              <Badge
                variant="outline"
                className="text-[9px] bg-primary/10 text-primary dark:text-purple-400 font-bold border-primary/20 animate-pulse"
              >
                Active
              </Badge>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function getBmiCategoryTh(bmi: number | null) {
  if (!bmi) return "ไม่ระบุ";
  if (bmi < 18.5) return "น้ำหนักต่ำกว่าเกณฑ์";
  if (bmi < 23.0) return "สมส่วน/ปกติ";
  if (bmi < 25.0) return "น้ำหนักเกิน";
  if (bmi < 30.0) return "โรคอ้วน";
  return "โรคอ้วนขั้นรุนแรง";
}

function SectionRecordPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const triggerBackgroundSync = () => {
    const savedUrl =
      typeof window !== "undefined" ? localStorage.getItem("srm_google_sheet_url") : null;
    if (savedUrl) fetch(savedUrl, { mode: "no-cors" }).catch(() => {});
  };

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isEquipped, setIsEquipped] = useState(false);
  const [isRippling, setIsRippling] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [viewTab, setViewTab] = useState<"scheduled" | "completed" | "all">("scheduled");

  // Create Appointment states
  const [createOpen, setCreateOpen] = useState(false);
  const [createSubjectId, setCreateSubjectId] = useState("");
  const [subjectSearchTerm, setSubjectSearchTerm] = useState("");
  const [createTime, setCreateTime] = useState("09:00");
  const [createEndTime, setCreateEndTime] = useState("12:00");
  const [appointmentDate, setAppointmentDate] = useState("");

  const search = Route.useSearch() as { addForSubject?: string };
  useEffect(() => {
    if (search?.addForSubject) {
      setCreateSubjectId(search.addForSubject);
      setCreateOpen(true);
    }
  }, [search?.addForSubject]);

  const checkOverlap = (
    allSessions: any[],
    newStart: Date,
    newEndTimeStr: string,
    excludeSessionId?: string,
  ) => {
    const [eh, em] = newEndTimeStr.split(":").map(Number);
    const newEnd = new Date(newStart);
    newEnd.setHours(eh, em, 0, 0);
    if (newEnd.getTime() < newStart.getTime()) {
      newEnd.setDate(newEnd.getDate() + 1);
    }

    const durationHours = (newEnd.getTime() - newStart.getTime()) / (1000 * 60 * 60);
    if (durationHours <= 0) {
      throw new Error("เวลาเสร็จสิ้นต้องอยู่หลังเวลาเริ่มต้น");
    }
    if (durationHours > 12) {
      throw new Error("ระยะเวลาการนัดหมายไม่ควรเกิน 12 ชั่วโมง");
    }

    for (const s of allSessions) {
      if (excludeSessionId && s.id === excludeSessionId) continue;
      if (!s.scheduled_at) continue;

      const sStart = new Date(s.scheduled_at);
      if (isNaN(sStart.getTime())) continue;

      const sh = sStart.getHours();
      const sm = sStart.getMinutes();
      const defaultEnd = `${String((sh + 3) % 24).padStart(2, "0")}:${String(sm).padStart(2, "0")}`;
      const sEndT = (s.pre_check as any)?.scheduled_end_time || defaultEnd;

      const [seh, sem] = sEndT.split(":").map(Number);
      const sEnd = new Date(sStart);
      sEnd.setHours(seh, sem, 0, 0);
      if (sEnd.getTime() < sStart.getTime()) {
        sEnd.setDate(sEnd.getDate() + 1);
      }

      // Check overlap
      if (newStart.getTime() < sEnd.getTime() && sStart.getTime() < newEnd.getTime()) {
        const startT = sStart.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
        const subName = s.subjects
          ? `${s.subjects.first_name || ""}${s.subjects.nickname ? ` (${s.subjects.nickname})` : ""}`
          : "อาสาสมัครท่านอื่น";
        throw new Error(
          `ช่วงเวลาดังกล่าวซ้อนทับกับนัดหมายของ ${subName} (${startT} - ${sEndT} น.)`,
        );
      }
    }
  };

  const createAppointment = useMutation({
    mutationFn: async () => {
      if (!createSubjectId || !appointmentDate) throw new Error("เลือกอาสาสมัครและวันที่");
      const [hh, mm] = createTime.split(":").map(Number);
      const [year, month, day] = appointmentDate.split("-").map(Number);
      const dt = new Date(year, month - 1, day, hh, mm, 0, 0);

      // Fetch latest sessions from Supabase to prevent overlapping
      const { data: latestSessions, error: fetchError } = await supabase.from("lab_sessions")
        .select(`
          id, 
          scheduled_at, 
          pre_check, 
          status,
          subjects (
            first_name,
            nickname
          )
        `);

      if (fetchError) throw fetchError;

      checkOverlap(latestSessions || [], dt, createEndTime);

      const { error } = await supabase.from("lab_sessions").insert({
        subject_id: createSubjectId,
        scheduled_at: dt.toISOString(),
        status: "scheduled",
        pre_check: { scheduled_end_time: createEndTime },
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("เพิ่มนัดหมายแล้ว");
      triggerBackgroundSync();
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["all-subjects-for-appointment"] });
      qc.invalidateQueries({ queryKey: ["approved-subjects"] });
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      setCreateOpen(false);
      setCreateSubjectId("");
      setSubjectSearchTerm("");
      setAppointmentDate("");

      const googleSheetUrl = localStorage.getItem("srm_google_sheet_url");
      if (googleSheetUrl) {
        fetch(googleSheetUrl, {
          method: "POST",
          mode: "no-cors",
          body: JSON.stringify({ trigger: true }),
        }).catch(() => {});
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Time states
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  const [currentDateStr, setCurrentDateStr] = useState("");

  // Editing dialog states
  const [editingSession, setEditingSession] = useState<any | null>(null);
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editTime, setEditTime] = useState("09:00");
  const [editDate, setEditDate] = useState("");
  const [editEndTime, setEditEndTime] = useState("12:00");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
        }) + " น.",
      );
      setCurrentDateStr(
        now.toLocaleDateString("th-TH", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset equipment checklist when selected subject changes
  useEffect(() => {
    setIsEquipped(false);
  }, [selectedSessionId]);

  // Fetch ALL subjects in the database so admin can schedule round 1, round 2, or re-record for anyone
  const { data: rawSubjects = [] } = useQuery({
    queryKey: ["all-subjects-for-appointment"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, first_name, last_name, nickname, status, subject_code, created_at");
      if (error) throw error;
      return data ?? [];
    },
  });

  const subjects = useMemo(() => {
    return [...rawSubjects].sort((a: any, b: any) => {
      const codeA = a.subject_code || "";
      const codeB = b.subject_code || "";
      if (codeA && codeB) {
        return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: "base" });
      }
      if (codeA) return -1;
      if (codeB) return 1;
      const nameA = `${a.first_name || ""} ${a.last_name || ""}`;
      const nameB = `${b.first_name || ""} ${b.last_name || ""}`;
      return nameA.localeCompare(nameB, "th");
    });
  }, [rawSubjects]);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lab_sessions")
        .select(
          `
          id, 
          scheduled_at, 
          status, 
          subject_id, 
          pre_check, 
          section1, 
          section2, 
          section3, 
          section4, 
          notes, 
          subjects (
            *
          )
        `,
        )
        .order("scheduled_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((sess: any) => {
        if (sess.subjects) {
          sess.subjects.health_env_surveys = [
            {
              current_address: sess.subjects.current_address,
              hometown_address: sess.subjects.hometown_address,
              residence_duration: sess.subjects.residence_duration,
              pollution_sources: sess.subjects.pollution_sources,
              window_frequency: sess.subjects.window_frequency,
            },
          ];
        }
        return sess;
      });
    },
  });

  // Check if a day has any sessions for the calendar dots (matching view status)
  const hasSessionModifier = (date: Date) => {
    return sessions.some((s) => {
      const sessionDate = new Date(s.scheduled_at);
      const matchesStatus =
        viewTab === "scheduled"
          ? s.status !== "completed"
          : viewTab === "completed"
            ? s.status === "completed"
            : true;
      return (
        matchesStatus &&
        sessionDate.getDate() === date.getDate() &&
        sessionDate.getMonth() === date.getMonth() &&
        sessionDate.getFullYear() === date.getFullYear()
      );
    });
  };

  // Filter sessions by search term, status filter, and selected date
  const filteredSessions = sessions.filter((s) => {
    const schedDate = new Date(s.scheduled_at);
    const matchesDate =
      !selectedDate ||
      (schedDate.getDate() === selectedDate.getDate() &&
        schedDate.getMonth() === selectedDate.getMonth() &&
        schedDate.getFullYear() === selectedDate.getFullYear());
    const subjectName =
      `${s.subjects?.first_name || ""} ${s.subjects?.last_name || ""}`.toLowerCase();
    const matchesSearch = subjectName.includes(searchTerm.toLowerCase());

    // Filter by viewTab when statusFilter is "all"
    const matchesStatus =
      statusFilter === "all"
        ? viewTab === "scheduled"
          ? s.status !== "completed"
          : viewTab === "completed"
            ? s.status === "completed"
            : true
        : s.status === statusFilter;

    return matchesDate && matchesSearch && matchesStatus;
  });

  // Default select first session on load or date change
  useEffect(() => {
    if (filteredSessions.length > 0) {
      const exists = filteredSessions.some((s) => s.id === selectedSessionId);
      if (!exists) {
        setSelectedSessionId(filteredSessions[0].id);
      }
    } else {
      setSelectedSessionId(null);
    }
  }, [filteredSessions, selectedSessionId]);

  const getSubjectSessionLabel = (subId: string, sessId: string) => {
    const subSessions = [...sessions]
      .filter((s) => s.subject_id === subId)
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());

    if (subSessions.length <= 1) return "";
    const index = subSessions.findIndex((s) => s.id === sessId);
    return ` (ครั้งที่ ${index + 1})`;
  };

  const filteredSubjectsForSelect = useMemo(() => {
    if (!subjectSearchTerm.trim()) return subjects;
    const term = subjectSearchTerm.toLowerCase().trim();
    return subjects.filter((s: any) => {
      const code = (s.subject_code || "").toLowerCase();
      const name = `${s.first_name || ""} ${s.last_name || ""}`.toLowerCase();
      const nick = (s.nickname || "").toLowerCase();
      return code.includes(term) || name.includes(term) || nick.includes(term);
    });
  }, [subjects, subjectSearchTerm]);

  const getSubjectSessionHint = (subId: string) => {
    const subSessions = sessions.filter((s: any) => s.subject_id === subId);
    const completedCount = subSessions.filter((s: any) => s.status === "completed").length;
    const scheduledCount = subSessions.filter(
      (s: any) => s.status === "scheduled" || s.status === "in_progress",
    ).length;

    if (completedCount === 0 && scheduledCount === 0) {
      return "รอบที่ 1 (ยังไม่เคยเก็บ)";
    }
    if (completedCount > 0 && scheduledCount === 0) {
      return `รอบที่ ${completedCount + 1} (เสร็จแล้ว ${completedCount} ครั้ง)`;
    }
    if (scheduledCount > 0) {
      return `มีคิวนัดแล้ว ${scheduledCount} คิว (เสร็จแล้ว ${completedCount} ครั้ง)`;
    }
    return `รอบที่ ${completedCount + 1}`;
  };

  const updateSession = useMutation({
    mutationFn: async (input: {
      id: string;
      subjectId: string;
      scheduledAt: string;
      endTime: string;
    }) => {
      const { data: existing } = await supabase
        .from("lab_sessions")
        .select("pre_check")
        .eq("id", input.id)
        .single();

      const mergedPrecheck = {
        ...((existing?.pre_check as any) || {}),
        scheduled_end_time: input.endTime,
      };

      const { error } = await supabase
        .from("lab_sessions")
        .update({
          subject_id: input.subjectId,
          scheduled_at: input.scheduledAt,
          pre_check: mergedPrecheck,
        } as never)
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("แก้ไขนัดหมายเรียบร้อย");
      triggerBackgroundSync();
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["all-subjects-for-appointment"] });
      qc.invalidateQueries({ queryKey: ["approved-subjects"] });
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      setEditingSession(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const sess = sessions.find((s: any) => s.id === id);
      const subId = sess?.subject_id;

      const { error } = await supabase.from("lab_sessions").delete().eq("id", id);
      if (error) throw error;

      if (subId) {
        const { data: remainingSessions } = await supabase
          .from("lab_sessions")
          .select("id, status")
          .eq("subject_id", subId);

        const hasCompleted = remainingSessions?.some((s: any) => s.status === "completed");
        if (!hasCompleted) {
          await supabase
            .from("subjects")
            .update({ status: "approved" as any })
            .eq("id", subId);
        }
      }
    },
    onSuccess: () => {
      toast.success("ลบนัดหมายแล้ว");
      triggerBackgroundSync();
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["all-subjects-for-appointment"] });
      qc.invalidateQueries({ queryKey: ["approved-subjects"] });
      qc.invalidateQueries({ queryKey: ["subjects-list"] });
      qc.invalidateQueries({ queryKey: ["quota-summary"] });
      qc.invalidateQueries({ queryKey: ["pending-subjects-count"] });
      setSelectedSessionId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Calculate current active structures
  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null;
  const activeSubject = selectedSession?.subjects || null;

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">บันทึกและติดตามการทดลอง</h1>
          <p className="text-sm text-muted-foreground">
            จัดการและบันทึกข้อมูลการทดลองอย่างเป็นระบบ
          </p>
        </div>
        <div className="flex items-center gap-2 bg-muted/40 px-4 py-2 rounded-xl border text-xs font-semibold text-muted-foreground select-none shrink-0 self-start sm:self-center">
          <Clock className="size-4 text-primary animate-pulse" />
          <span>{currentDateStr}</span>
          <span className="h-3 w-px bg-border" />
          <span className="font-mono text-primary dark:text-purple-400">{currentTimeStr}</span>
        </div>
      </header>

      {/* SPLIT VIEW LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: ACTIVE FOLDER */}
        <div className="lg:col-span-8 space-y-1">
          {/* Folder Tab Header */}
          <div className="flex">
            <div className="bg-white/40 dark:bg-slate-900/35 backdrop-blur-md border-x border-t border-slate-200/40 dark:border-slate-800/40 px-5 py-2.5 rounded-t-xl font-bold text-xs text-primary flex items-center gap-2 shadow-[0_-2px_6px_rgba(0,0,0,0.01)] -mb-[1px] z-10 select-none">
              <FolderOpen className="size-4 text-primary" />
              ข้อมูลผู้เข้าร่วมการทดลอง
            </div>
            <div className="flex-1 border-b border-slate-200/40 dark:border-slate-800/40" />
          </div>

          {/* Folder Content Card */}
          <div className="bg-white/50 dark:bg-slate-900/45 backdrop-blur-md border border-slate-200/40 dark:border-slate-800/40 rounded-b-2xl rounded-tr-2xl p-6 shadow-md shadow-slate-100/5 min-h-[520px] flex flex-col justify-between gap-6">
            {activeSubject && selectedSession ? (
              <>
                <div className="space-y-6">
                  {/* Subject Summary Header */}
                  <div className="flex items-start justify-between gap-4 border-b pb-4">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div
                        className={cn(
                          "size-16 rounded-full flex items-center justify-center border shadow-xs shrink-0 select-none",
                          activeSubject.gender === "female"
                            ? "bg-accent text-primary border-primary/25 dark:bg-purple-950/40 dark:text-purple-400"
                            : activeSubject.gender === "male"
                              ? "bg-secondary text-secondary-foreground border-secondary-foreground/25 dark:bg-blue-950/40 dark:text-blue-400"
                              : "bg-muted text-muted-foreground border-border/50",
                        )}
                      >
                        <User className="size-8 opacity-80" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap leading-tight">
                          {activeSubject.first_name} {activeSubject.last_name}
                          {activeSubject.nickname ? (
                            <span className="text-sm font-semibold text-muted-foreground">
                              ({activeSubject.nickname})
                            </span>
                          ) : null}
                          {getSubjectSessionLabel(selectedSession.subject_id, selectedSession.id)}
                        </h2>
                        <div className="flex items-center gap-2.5 text-xs text-muted-foreground mt-1 flex-wrap font-semibold">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[10px]">
                            ID: {activeSubject.subject_code || "EXP-TEMP"}
                          </span>
                          <span className="h-3 w-px bg-border" />
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="size-3.5" />
                            {formatDateSafe(selectedSession.scheduled_at, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            {formatTimeSafe(selectedSession.scheduled_at, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            น.
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Manage Buttons */}
                    <div className="flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="ghost"
                        className="h-8 w-8 p-0 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                        onClick={() => {
                          setEditingSession(selectedSession);
                          setEditSubjectId(selectedSession.subject_id);
                          const dt = new Date(selectedSession.scheduled_at);
                          const startT = dt.toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          });
                          setEditTime(startT);
                          setEditDate(dt.toISOString().slice(0, 10));
                          const [sh, sm] = startT.split(":").map(Number);
                          const defaultEnd = `${String((sh + 3) % 24).padStart(2, "0")}:${String(sm).padStart(2, "0")}`;
                          setEditEndTime(
                            (selectedSession.pre_check as any)?.scheduled_end_time || defaultEnd,
                          );
                        }}
                        title="แก้ไขนัดหมาย"
                      >
                        <Pencil className="size-4 text-muted-foreground hover:text-foreground" />
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        className="h-8 w-8 p-0 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 hover:text-rose-700 shrink-0"
                        onClick={() => {
                          if (confirm("ต้องการลบนัดหมายนี้ใช่หรือไม่?")) {
                            remove.mutate(selectedSession.id);
                          }
                        }}
                        title="ลบนัดหมาย"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Details Grid & Stepper */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Basic info columns (2/3 width) */}
                    <div className="md:col-span-2 grid grid-cols-2 gap-4 text-xs font-semibold">
                      {/* Age */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <User className="size-3.5" />
                          <span>อายุ</span>
                        </div>
                        <p className="font-bold text-foreground text-sm">
                          {activeSubject.age ? `${activeSubject.age} ปี` : "-"}
                        </p>
                      </div>

                      {/* Gender */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <Activity className="size-3.5" />
                          <span>เพศ</span>
                        </div>
                        <p className="font-bold text-foreground text-sm">
                          {activeSubject.gender === "female"
                            ? "หญิง"
                            : activeSubject.gender === "male"
                              ? "ชาย"
                              : "อื่นๆ"}
                        </p>
                      </div>

                      {/* Contact Channel */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs col-span-2">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <Phone className="size-3.5" />
                          <span>ช่องทางการติดต่อ</span>
                        </div>
                        <div className="font-bold text-foreground text-sm space-y-1">
                          <div>
                            <span className="text-muted-foreground font-semibold text-[10px]">
                              เบอร์โทร:
                            </span>{" "}
                            {activeSubject.phone || activeSubject.phone_number || "-"}
                          </div>
                          {activeSubject.email && (
                            <div>
                              <span className="text-muted-foreground font-semibold text-[10px]">
                                อีเมล:
                              </span>{" "}
                              {activeSubject.email}
                            </div>
                          )}
                          {activeSubject.contact_channel && (
                            <div>
                              <span className="text-muted-foreground font-semibold text-[10px]">
                                ช่องทางติดต่อสำรอง (FB/IG/Line):
                              </span>{" "}
                              {activeSubject.contact_channel}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* BMI */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <ClipboardList className="size-3.5" />
                          <span>ดัชนีมวลกาย (BMI)</span>
                        </div>
                        <p className="font-bold text-foreground text-sm">
                          {activeSubject.bmi ? (
                            <>
                              {Number(activeSubject.bmi).toFixed(1)}{" "}
                              <span className="text-xs font-normal text-muted-foreground">
                                ({getBmiCategoryTh(activeSubject.bmi)})
                              </span>
                            </>
                          ) : (
                            "-"
                          )}
                        </p>
                      </div>

                      {/* Weight & Height */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs grid grid-cols-2 gap-2">
                        <div>
                          <div className="text-[10px] text-muted-foreground font-medium">
                            น้ำหนัก
                          </div>
                          <p className="font-bold text-foreground text-sm">
                            {activeSubject.weight_kg ? `${activeSubject.weight_kg} กก.` : "-"}
                          </p>
                        </div>
                        <div>
                          <div className="text-[10px] text-muted-foreground font-medium">
                            ส่วนสูง
                          </div>
                          <p className="font-bold text-foreground text-sm">
                            {activeSubject.height_cm ? `${activeSubject.height_cm} ซม.` : "-"}
                          </p>
                        </div>
                      </div>

                      {/* Allergy Group */}
                      <div className="space-y-1 bg-slate-50/15 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/20 dark:border-slate-800/25 backdrop-blur-xs col-span-2">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <FolderOpen className="size-3.5" />
                          <span>กลุ่มโรคภูมิแพ้</span>
                        </div>
                        <div className="pt-0.5 flex items-center gap-2 flex-wrap">
                          <Badge
                            variant={
                              activeSubject.allergy_group === "allergic" ? "secondary" : "outline"
                            }
                            className="text-xs font-bold px-2.5 py-0.5"
                          >
                            {activeSubject.allergy_group === "allergic"
                              ? "กลุ่มภูมิแพ้"
                              : "กลุ่มควบคุม (ไม่ใช่ภูมิแพ้)"}
                          </Badge>
                          {activeSubject.allergy_diagnosed && (
                            <span className="text-xs text-muted-foreground font-semibold">
                              ({activeSubject.allergy_diagnosed})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Stepper column (1/3 width) */}
                    <div>
                      <Stepper status={selectedSession.status} />
                    </div>
                  </div>
                </div>

                {/* Bottom Action Glow Bar */}
                <div className="bg-accent/10 border border-primary/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-6 mt-auto">
                  {/* Checklist (Left) */}
                  <div className="flex items-center select-none">
                    <button
                      type="button"
                      onClick={() => setIsEquipped(!isEquipped)}
                      className="flex items-center gap-2.5 cursor-pointer bg-background py-2.5 px-4 rounded-xl border border-primary/10 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all shadow-xs focus:outline-none"
                    >
                      <CheckCircle2
                        className={cn(
                          "size-5 transition-all",
                          isEquipped
                            ? "text-emerald-500 fill-emerald-500/20 scale-105"
                            : "text-muted-foreground/40",
                        )}
                      />
                      <span className="text-xs font-bold text-foreground">เตรียมอุปกรณ์แล้ว</span>
                    </button>
                  </div>

                  {/* Play Core Button (Center) */}
                  <div className="flex flex-col items-center text-center space-y-1.5 select-none">
                    <div className="relative flex items-center justify-center size-14">
                      {/* Concentric ripples */}
                      {isRippling && (
                        <>
                          <div className="absolute size-14 rounded-full border-2 border-primary/60 dark:border-purple-400/60 animate-ripple-1 pointer-events-none z-0" />
                          <div className="absolute size-14 rounded-full border border-primary/40 dark:border-purple-400/40 animate-ripple-2 pointer-events-none z-0" />
                          <div className="absolute size-14 rounded-full border border-primary/20 dark:border-purple-400/20 animate-ripple-3 pointer-events-none z-0" />
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (!isEquipped) {
                            toast.warning(
                              "โปรดเตรียมอุปกรณ์และติ๊กเครื่องหมาย 'เตรียมอุปกรณ์แล้ว' ก่อนเริ่มเก็บบันทึกข้อมูล",
                            );
                            return;
                          }
                          setIsRippling(true);
                          setTimeout(() => {
                            setActiveSessionId(selectedSession.id);
                            setIsRippling(false);
                          }, 600);
                        }}
                        className={cn(
                          "relative z-10 size-14 rounded-full bg-gradient-to-tr from-primary via-primary/95 to-secondary-foreground text-white flex items-center justify-center transition-all duration-300 cursor-pointer shadow-md shadow-primary/25",
                          "hover:scale-110 hover:shadow-lg hover:shadow-primary/35 hover:brightness-105",
                          "active:scale-95 active:duration-75",
                          isRippling ? "scale-90 brightness-90 shadow-inner" : "",
                        )}
                      >
                        <Activity
                          className={cn(
                            "size-6 text-white transition-all duration-300",
                            isRippling ? "animate-pulse" : "group-hover:scale-110",
                          )}
                        />
                      </button>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-foreground">
                        {selectedSession.status === "completed"
                          ? "แก้ไขการบันทึกข้อมูล"
                          : selectedSession.status === "in_progress"
                            ? "ดำเนินการบันทึกต่อ"
                            : "เริ่มการบันทึกข้อมูล"}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        เพื่อเก็บสัญญาณและข้อมูลการทดลอง
                      </p>
                    </div>
                  </div>

                  {/* Profile Link (Right) */}
                  <div>
                    <Button
                      variant="outline"
                      onClick={() =>
                        navigate({ to: "/admin/subjects", search: { subjectId: activeSubject.id } })
                      }
                      className="gap-2 text-xs font-bold border-primary/20 hover:bg-primary/5 text-primary shadow-xs"
                    >
                      <FolderOpen className="size-4" />
                      ดูประวัติของซับเจค
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3 select-none">
                <ClipboardList className="size-12 text-muted-foreground/30" />
                <p className="text-sm font-semibold text-muted-foreground">
                  เลือกผู้เข้าทดลองจากรายการด้านขวา เพื่อดูรายละเอียดและเริ่มบันทึกข้อมูล
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SUBJECT LIST SCHEDULE */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="shadow-md shadow-slate-100/5 border-slate-200/40 dark:border-slate-800/40 bg-white/50 dark:bg-slate-900/45 backdrop-blur-md">
            <CardHeader className="pb-3 border-b border-slate-200/40 dark:border-slate-800/40 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 select-none">
                  <CalendarIcon className="size-4 text-primary" />
                  <span>ปฏิทินตรวจสอบตามวันที่</span>
                </CardTitle>
                <Button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  size="xs"
                  className="h-6 text-[9px] font-bold px-2 rounded-lg cursor-pointer transition-all bg-primary hover:bg-primary/95 text-white border-none flex items-center gap-1 shadow-xs shadow-primary/10 shrink-0"
                >
                  <Plus className="size-3" />
                  เพิ่มนัดหมาย
                </Button>
              </div>
              <div className="flex flex-col items-center w-full space-y-3">
                <CalendarUI
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    if (date) {
                      const dateScheduledCount = sessions.filter((s) => {
                        const d = new Date(s.scheduled_at);
                        return (
                          s.status !== "completed" &&
                          d.getDate() === date.getDate() &&
                          d.getMonth() === date.getMonth() &&
                          d.getFullYear() === date.getFullYear()
                        );
                      }).length;

                      const dateCompletedCount = sessions.filter((s) => {
                        const d = new Date(s.scheduled_at);
                        return (
                          s.status === "completed" &&
                          d.getDate() === date.getDate() &&
                          d.getMonth() === date.getMonth() &&
                          d.getFullYear() === date.getFullYear()
                        );
                      }).length;

                      if (
                        viewTab === "scheduled" &&
                        dateScheduledCount === 0 &&
                        dateCompletedCount > 0
                      ) {
                        setViewTab("completed");
                      }
                    }
                  }}
                  modifiers={{
                    hasSession: hasSessionModifier,
                  }}
                  modifiersClassNames={{
                    hasSession:
                      "bg-accent text-primary font-bold border border-primary/30 rounded-md hover:bg-accent/80",
                  }}
                  className="border border-slate-200/20 dark:border-slate-800/20 rounded-xl p-2.5 bg-background/25 dark:bg-slate-950/15 backdrop-blur-xs w-full max-w-[280px]"
                />

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground bg-slate-50/10 dark:bg-slate-950/15 py-1.5 px-2.5 rounded-lg border border-slate-200/20 dark:border-slate-800/20 w-full max-w-[280px] select-none font-semibold">
                  <div className="size-4 rounded border border-primary/30 bg-accent text-primary flex items-center justify-center shrink-0">
                    <Check className="size-2.5" />
                  </div>
                  <span>วันที่มีนัดหมายตรวจ/เก็บข้อมูล</span>
                </div>

                {selectedDate && (
                  <div className="flex justify-between items-center w-full max-w-[280px] pt-0.5">
                    <span className="text-[9px] text-muted-foreground font-semibold">
                      เลือกวันที่:{" "}
                      {selectedDate.toLocaleDateString("th-TH", { day: "numeric", month: "short" })}
                    </span>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="h-5 text-[9px] text-primary hover:text-primary/80 cursor-pointer px-1.5 py-0"
                      onClick={() => setSelectedDate(undefined)}
                    >
                      แสดงทั้งหมด
                    </Button>
                  </div>
                )}

                {/* Tab Switcher Toggles (Dashboard Style) */}
                <div className="flex gap-1 bg-slate-100/60 dark:bg-slate-950/20 p-1 rounded-lg w-full max-w-[340px] border border-slate-200/30 dark:border-slate-800/30 text-[10px] select-none">
                  <button
                    type="button"
                    className={cn(
                      "flex-1 py-1.5 rounded-md font-bold transition-all cursor-pointer flex items-center justify-center gap-1",
                      viewTab === "scheduled"
                        ? "bg-background text-foreground shadow-xs border border-slate-200/20 dark:border-slate-800/25"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      setViewTab("scheduled");
                      setStatusFilter("all");
                    }}
                  >
                    <Clock className="size-3" />
                    คิวนัดหมาย ({sessions.filter((s: any) => s.status !== "completed").length})
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "flex-1 py-1.5 rounded-md font-bold transition-all cursor-pointer flex items-center justify-center gap-1",
                      viewTab === "completed"
                        ? "bg-background text-foreground shadow-xs border border-slate-200/20 dark:border-slate-800/25"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      setViewTab("completed");
                      setStatusFilter("all");
                    }}
                  >
                    <CheckCircle2 className="size-3" />
                    เก็บข้อมูลแล้ว ({sessions.filter((s: any) => s.status === "completed").length})
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "flex-1 py-1.5 rounded-md font-bold transition-all cursor-pointer flex items-center justify-center gap-1",
                      viewTab === "all"
                        ? "bg-background text-foreground shadow-xs border border-slate-200/20 dark:border-slate-800/25"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      setViewTab("all");
                      setStatusFilter("all");
                    }}
                  >
                    <ClipboardList className="size-3" />
                    ทั้งหมด ({sessions.length})
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {/* Today's list metadata */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 col-span-2">
                  <h4 className="text-xs font-bold text-foreground">
                    {viewTab === "completed"
                      ? "เก็บข้อมูลแล้วตามวันที่"
                      : viewTab === "all"
                        ? "รายการนัดหมายทั้งหมดตามวันที่"
                        : "ผู้เข้าทดลองตามวันที่"}{" "}
                    {selectedDate
                      ? `(${selectedDate.toLocaleDateString("th-TH", { day: "numeric", month: "short" })})`
                      : "(ทั้งหมด)"}
                  </h4>
                  <p className="text-[10px] text-muted-foreground">
                    {viewTab === "completed"
                      ? "รายชื่ออาสาสมัครที่บันทึกข้อมูลเสร็จสิ้นแล้ว"
                      : viewTab === "all"
                        ? "รายชื่อนัดหมายทั้งหมดทั้งที่เสร็จสิ้นและรอดำเนินการ"
                        : "รายชื่อนัดหมายการทดลองที่ต้องลงบันทึกวันนี้"}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-bold">
                    {filteredSessions.length} คน
                  </Badge>
                  <div className="flex items-center gap-1 select-none">
                    <div className="size-2 rounded-full bg-emerald-500" title="เสร็จสิ้น" />
                    <div className="size-2 rounded-full bg-primary" title="กำลังดำเนินการ" />
                    <div className="size-2 rounded-full bg-amber-500" title="รอคิว" />
                  </div>
                </div>
              </div>

              {/* Search bar and Filters */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    placeholder="ค้นหาชื่ออาสาสมัคร..."
                    className="pl-8 text-xs h-9 bg-background/40 backdrop-blur-xs border-slate-200/40 dark:border-slate-800/40"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full text-xs h-9 bg-background/40 backdrop-blur-xs border-slate-200/40 dark:border-slate-800/40">
                    <SelectValue placeholder="สถานะทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">สถานะทั้งหมด</SelectItem>
                    <SelectItem value="scheduled">รอเริ่ม</SelectItem>
                    <SelectItem value="in_progress">กำลังทดลอง</SelectItem>
                    <SelectItem value="completed">เสร็จสิ้น</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Subject list scrollable list */}
              {isLoading ? (
                <div className="text-center py-12 text-xs text-muted-foreground">
                  กำลังโหลดข้อมูลการทดลอง…
                </div>
              ) : filteredSessions.length === 0 ? (
                <div className="text-center py-10 text-xs text-muted-foreground select-none space-y-3">
                  <p>
                    {viewTab === "scheduled"
                      ? "ไม่พบรายการนัดหมายที่รอดำเนินการ"
                      : viewTab === "completed"
                        ? "ไม่พบรายการที่เก็บข้อมูลเสร็จแล้ว"
                        : "ไม่พบรายการนัดหมาย"}
                    {selectedDate
                      ? ` ในวันที่ ${selectedDate.toLocaleDateString("th-TH", { day: "numeric", month: "short" })}`
                      : ""}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {selectedDate &&
                      sessions.some((s) => {
                        const d = new Date(s.scheduled_at);
                        return (
                          s.status === "completed" &&
                          d.getDate() === selectedDate.getDate() &&
                          d.getMonth() === selectedDate.getMonth() &&
                          d.getFullYear() === selectedDate.getFullYear()
                        );
                      }) &&
                      viewTab !== "completed" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 gap-1.5 cursor-pointer"
                          onClick={() => setViewTab("completed")}
                        >
                          <CheckCircle2 className="size-3.5 text-emerald-500" />
                          ดูรายการที่เก็บข้อมูลเสร็จแล้ว (
                          {
                            sessions.filter((s) => {
                              const d = new Date(s.scheduled_at);
                              return (
                                s.status === "completed" &&
                                d.getDate() === selectedDate.getDate() &&
                                d.getMonth() === selectedDate.getMonth() &&
                                d.getFullYear() === selectedDate.getFullYear()
                              );
                            }).length
                          }{" "}
                          รายการ)
                        </Button>
                      )}
                    {viewTab !== "all" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-primary cursor-pointer border border-primary/20"
                        onClick={() => setViewTab("all")}
                      >
                        <ClipboardList className="size-3.5 mr-1" />
                        แสดงรายการทั้งหมด ({sessions.length})
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {filteredSessions.map((s) => {
                    const isSelected = s.id === selectedSessionId;
                    const schedDate = new Date(s.scheduled_at);
                    const timeStr =
                      schedDate.toLocaleTimeString("th-TH", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }) + " น.";
                    const isFem = s.subjects?.gender === "female";
                    const avatarClass = isFem
                      ? "bg-accent text-primary border-primary/20 dark:bg-purple-950/40 dark:text-purple-400"
                      : "bg-secondary text-secondary-foreground border-secondary-foreground/20 dark:bg-blue-950/40 dark:text-blue-400";

                    return (
                      <div
                        key={s.id}
                        onClick={() => setSelectedSessionId(s.id)}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:bg-white/40 dark:hover:bg-slate-800/25 relative select-none backdrop-blur-xs",
                          isSelected
                            ? "border-primary bg-accent/25 dark:bg-accent/15 shadow-xs"
                            : "border-slate-200/30 dark:border-slate-800/20 bg-white/30 dark:bg-slate-900/25",
                        )}
                      >
                        {/* Selected strip marker */}
                        {isSelected && (
                          <div className="absolute left-0 top-3 bottom-3 w-1 bg-primary rounded-r-md" />
                        )}

                        {/* Profile Avatar */}
                        <div
                          className={cn(
                            "size-9 rounded-full flex items-center justify-center border shrink-0",
                            avatarClass,
                          )}
                        >
                          <User className="size-4.5 opacity-75" />
                        </div>

                        {/* Subject Profile summary details */}
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <h4 className="font-bold text-xs text-foreground truncate">
                            {s.subjects?.first_name} {s.subjects?.last_name}
                          </h4>
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock className="size-3" />
                            <span>{timeStr}</span>
                          </div>
                        </div>

                        {/* Status Label */}
                        <div className="shrink-0 flex items-center gap-1.5">
                          {s.status === "completed" ? (
                            <Badge className="text-[9px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold px-1.5 h-5">
                              เสร็จสิ้น
                            </Badge>
                          ) : s.status === "in_progress" ? (
                            <Badge className="text-[9px] bg-primary/10 text-primary border-primary/20 font-bold px-1.5 h-5 animate-pulse">
                              กำลังทดลอง
                            </Badge>
                          ) : (
                            <Badge className="text-[9px] bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold px-1.5 h-5">
                              รอเริ่ม
                            </Badge>
                          )}
                          <ChevronRight className="size-3.5 text-muted-foreground" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* EDITING SESSION SCHEDULE DIALOG */}
      <Dialog open={!!editingSession} onOpenChange={(o) => !o && setEditingSession(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-semibold text-base">แก้ไขนัดหมาย</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs font-semibold">วันที่</Label>
              <Input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">อาสาสมัคร</Label>
              <Select value={editSubjectId} onValueChange={setEditSubjectId}>
                <SelectTrigger>
                  <SelectValue placeholder="เลือกอาสาสมัคร" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {subjects.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.subject_code ? `[${s.subject_code}] ` : ""}
                      {s.first_name} {s.last_name}
                      {s.nickname ? ` (${s.nickname})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">เวลาเริ่มต้น</Label>
                <Input
                  type="time"
                  value={editTime}
                  onChange={(e) => {
                    setEditTime(e.target.value);
                    const [hh, mm] = e.target.value.split(":").map(Number);
                    const endH = (hh + 3) % 24;
                    setEditEndTime(
                      `${String(endH).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
                    );
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">เวลาเสร็จสิ้น (ประมาณ 3 ชม.)</Label>
                <Input
                  type="time"
                  value={editEndTime}
                  onChange={(e) => setEditEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingSession(null)}>
              ยกเลิก
            </Button>
            <Button
              onClick={() => {
                if (!editSubjectId || !editDate || !editTime || !editEndTime) {
                  toast.warning("โปรดกรอกข้อมูลให้ครบถ้วน");
                  return;
                }
                const [hh, mm] = editTime.split(":").map(Number);
                const dt = new Date(editDate);
                dt.setHours(hh, mm, 0, 0);
                updateSession.mutate({
                  id: editingSession.id,
                  subjectId: editSubjectId,
                  scheduledAt: dt.toISOString(),
                  endTime: editEndTime,
                });
              }}
              disabled={updateSession.isPending}
            >
              บันทึก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE SESSION SCHEDULE DIALOG */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setSubjectSearchTerm("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-semibold text-base">เพิ่มนัดหมาย / เพิ่มรอบการทดลอง</DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">วันที่นัดหมาย</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal border border-input bg-background hover:bg-accent hover:text-accent-foreground",
                      !appointmentDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-70" />
                    {appointmentDate ? (
                      format(parseLocalDate(appointmentDate) || new Date(), "d MMMM yyyy", {
                        locale: th,
                      })
                    ) : (
                      <span>เลือกวันที่</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarUI
                    mode="single"
                    selected={parseLocalDate(appointmentDate)}
                    onSelect={(date) => {
                      if (date) {
                        setAppointmentDate(formatLocalDate(date));
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">เลือกอาสาสมัคร (ทุกท่านในระบบ)</Label>
                <span className="text-[10px] text-muted-foreground">
                  พบ {filteredSubjectsForSelect.length} / {subjects.length} ท่าน
                </span>
              </div>

              {/* Quick Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="ค้นหาชื่อ, สกุล, รหัส (เช่น S01, สมชาย)..."
                  value={subjectSearchTerm}
                  onChange={(e) => setSubjectSearchTerm(e.target.value)}
                  className="pl-8 text-xs h-8"
                />
                {subjectSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setSubjectSearchTerm("")}
                    className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Select value={createSubjectId} onValueChange={setCreateSubjectId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="-- แตะเพื่อเลือกอาสาสมัคร --" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {filteredSubjectsForSelect.map((s: any) => (
                    <SelectItem key={s.id} value={s.id} className="py-2 cursor-pointer">
                      <div className="flex flex-col text-left">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-foreground">
                            {s.subject_code ? `[${s.subject_code}] ` : ""}
                            {s.first_name} {s.last_name}
                            {s.nickname ? ` (${s.nickname})` : ""}
                          </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {getSubjectSessionHint(s.id)}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                  {filteredSubjectsForSelect.length === 0 && (
                    <div className="p-3 text-center text-xs text-muted-foreground">
                      {subjectSearchTerm ? "ไม่พบอาสาสมัครที่ตรงกับคำค้นหา" : "ไม่มีรายชื่ออาสาสมัครในระบบ"}
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">เวลาเริ่มต้น</Label>
                <Input
                  type="time"
                  value={createTime}
                  onChange={(e) => {
                    setCreateTime(e.target.value);
                    const [hh, mm] = e.target.value.split(":").map(Number);
                    const endH = (hh + 3) % 24;
                    setCreateEndTime(
                      `${String(endH).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
                    );
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">เวลาเสร็จสิ้น (ประมาณ 3 ชม.)</Label>
                <Input
                  type="time"
                  value={createEndTime}
                  onChange={(e) => setCreateEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setCreateOpen(false);
                setSubjectSearchTerm("");
              }}
            >
              ยกเลิก
            </Button>
            <Button
              onClick={() => createAppointment.mutate()}
              disabled={createAppointment.isPending}
            >
              บันทึกนัดหมาย
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ACTIVE LAB TRIAL EXPERIMENT WIZARD */}
      {activeSessionId && (
        <ExperimentWizardDialog
          sessionId={activeSessionId}
          onClose={() => {
            setActiveSessionId(null);
            qc.invalidateQueries({ queryKey: ["sessions"] });
            qc.invalidateQueries({ queryKey: ["all-subjects-for-appointment"] });
            qc.invalidateQueries({ queryKey: ["approved-subjects"] });
            qc.invalidateQueries({ queryKey: ["subjects-list"] });
            qc.invalidateQueries({ queryKey: ["quota-summary"] });
          }}
        />
      )}
    </div>
  );
}
