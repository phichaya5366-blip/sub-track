import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, Info, Calendar } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AVAILABLE_TIMES,
  ALLERGY_SYMPTOMS,
  bmiCategory,
  type AvailableTime,
} from "@/lib/form-constants";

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

export const Route = createFileRoute("/_authenticated/me")({
  component: MyApplicationPage,
});

type FormState = {
  title: string;
  first_name: string;
  last_name: string;
  nickname: string;
  gender: "male" | "female" | "other" | "";
  age: string;
  weight_kg: string;
  height_cm: string;
  phone: string;
  contact_channel: string;
  available_times: AvailableTime[];
  has_allergy: boolean | null;
  allergy_diagnosed: string;
  allergy_symptoms: string[];
  respiratory_disease: string;
  smoking: string;
  symptom_frequency: string;
  life_impact: string;
  antihistamine_use: string;
  birth_date: string;
};

const initial: FormState = {
  title: "",
  first_name: "",
  last_name: "",
  nickname: "",
  gender: "",
  age: "",
  weight_kg: "",
  height_cm: "",
  phone: "",
  contact_channel: "",
  available_times: [],
  has_allergy: null,
  allergy_diagnosed: "",
  allergy_symptoms: [],
  respiratory_disease: "",
  smoking: "",
  symptom_frequency: "",
  life_impact: "",
  antihistamine_use: "",
  birth_date: "",
};

function MyApplicationPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(initial);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const totalSteps = form.has_allergy === false ? 3 : 4;

  useEffect(() => {
    if (step > totalSteps) {
      setStep(totalSteps);
    }
  }, [form.has_allergy, step, totalSteps]);

  const handleAcknowledge = () => {
    setShowSuccessDialog(false);
    setIsEditing(false);
    qc.invalidateQueries({ queryKey: ["my-subject"] });
  };

  const { data: existing, isLoading } = useQuery({
    queryKey: ["my-subject"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from("subjects")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      return data;
    },
  });

  const { data: mySessions, isLoading: mySessionsLoading } = useQuery({
    queryKey: ["my-sessions", existing?.id],
    enabled: !!existing?.id,
    queryFn: async () => {
      if (!existing?.id) return [];
      const { data } = await supabase
        .from("lab_sessions")
        .select("*")
        .eq("subject_id", existing.id)
        .order("scheduled_at", { ascending: true });
      return data ?? [];
    },
  });

  useEffect(() => {
    if (existing) {
      setForm({
        title: (existing as any).title ?? "",
        first_name: existing.first_name ?? "",
        last_name: existing.last_name ?? "",
        nickname: existing.nickname ?? "",
        gender: (existing.gender as FormState["gender"]) ?? "",
        age: String(existing.age ?? ""),
        weight_kg: String(existing.weight_kg ?? ""),
        height_cm: String(existing.height_cm ?? ""),
        phone: existing.phone ?? "",
        contact_channel: existing.contact_channel ?? "",
        available_times: (existing.available_times as AvailableTime[]) ?? [],
        has_allergy: existing.has_allergy ?? null,
        allergy_diagnosed: existing.allergy_diagnosed ?? "",
        allergy_symptoms: (existing.allergy_symptoms as string[]) ?? [],
        respiratory_disease: existing.respiratory_disease ?? "",
        smoking: existing.smoking ?? "",
        symptom_frequency: existing.symptom_frequency ?? "",
        life_impact: existing.life_impact ?? "",
        antihistamine_use: existing.antihistamine_use ?? "",
        birth_date: (existing as any).birth_date ?? "",
      });
    }
  }, [existing]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      if (!form.gender) throw new Error("กรุณาเลือกเพศ");
      const payload = {
        user_id: user.id,
        title: form.title.trim() || null,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        nickname: form.nickname.trim() || null,
        gender: form.gender,
        age: Number(form.age),
        weight_kg: Number(form.weight_kg),
        height_cm: Number(form.height_cm),
        phone: form.phone.trim() || null,
        contact_channel: form.contact_channel.trim() || null,
        available_times: form.available_times,
        has_allergy: !!form.has_allergy,
        allergy_diagnosed: form.has_allergy ? form.allergy_diagnosed : null,
        allergy_symptoms: form.has_allergy ? form.allergy_symptoms : [],
        respiratory_disease: form.has_allergy ? form.respiratory_disease : null,
        smoking: form.smoking || null,
        symptom_frequency: form.has_allergy ? form.symptom_frequency || null : null,
        life_impact: form.has_allergy ? form.life_impact || null : null,
        antihistamine_use: form.has_allergy ? form.antihistamine_use || null : null,
        birth_date: form.birth_date || null,
      };

      // Pre-check quota
      const bmiCat = bmiCategory(payload.weight_kg, payload.height_cm);
      if (!bmiCat || !payload.gender) throw new Error("ข้อมูลไม่ครบ");
      const allergyGroup = payload.has_allergy ? "allergic" : "non_allergic";
      const { data: ok, error: qErr } = await supabase.rpc("check_quota_available", {
        _gender: payload.gender,
        _bmi_cat: bmiCat,
        _allergy: allergyGroup,
      });
      if (qErr) throw qErr;
      if (!ok) throw new Error(`โควตา ${payload.gender} / ${bmiCat} / ${allergyGroup} เต็มแล้ว`);

      if (existing) {
        const { error } = await supabase.from("subjects").update(payload).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("subjects").insert(payload as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(existing ? "อัปเดตข้อมูลแล้ว" : "ส่งใบสมัครแล้ว รอผู้ดูแลพิจารณา");
      qc.invalidateQueries({ queryKey: ["my-subject"] });
      setShowSuccessDialog(true);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading…
      </div>
    );

  const locked =
    existing && existing.status !== "pending" && !localStorage.getItem("srm_mock_session");

  if (existing && !isEditing) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              ยินดีต้อนรับ, คุณ {existing.first_name} {existing.last_name}
            </h1>
            <p className="text-xs text-muted-foreground">
              ระบบจัดเก็บบันทึกประวัติและนัดหมายการเก็บข้อมูลวิจัยของคุณ
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6 lg:col-span-1">
            {/* Status Card */}
            <Card className="border-primary/20 bg-muted/10 shadow-xs">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                  <Info className="size-4 text-primary" /> สถานะการเข้าร่วมการทดลอง
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">รหัสอาสาสมัครของคุณ</span>
                  <span className="font-mono font-bold text-foreground bg-muted py-0.5 px-2 rounded border">
                    {existing.subject_code || "รอยืนยันรหัส"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">สถานะใบสมัคร</span>
                  <Badge
                    className={cn(
                      "text-xs font-semibold py-0.5 px-2 rounded",
                      existing.status === "approved"
                        ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                        : existing.status === "pending"
                          ? "bg-amber-500 hover:bg-amber-600 text-white animate-pulse"
                          : existing.status === "completed"
                            ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                            : "bg-zinc-400 hover:bg-zinc-500 text-white",
                    )}
                  >
                    {existing.status === "approved"
                      ? "รอทำการเก็บข้อมูล"
                      : existing.status === "pending"
                        ? "รอพิจารณาคุณสมบัติ"
                        : existing.status === "completed"
                          ? "เสร็จสิ้นการเก็บข้อมูล"
                          : "ไม่ผ่านคุณสมบัติ"}
                  </Badge>
                </div>
                {existing.status === "pending" && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-400 leading-relaxed bg-amber-500/10 p-3 rounded-lg border border-amber-500/20 mt-2">
                    ใบสมัครของคุณกำลังอยู่ในขั้นตอนตรวจสอบความเข้ากันได้ของโควตาวิจัยและสุขภาพเบื้องต้น
                    เจ้าหน้าที่วิจัยจะทำการประสานงานกลับไปโดยเร็วที่สุด
                  </p>
                )}
                {existing.status === "approved" && (
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-400 leading-relaxed bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20 mt-2">
                    คุณสมบัติของคุณได้รับการอนุมัติเรียบร้อยแล้ว!
                    กรุณาตรวจสอบรอบนัดหมายในกล่องตารางนัดหมายด้านข้าง
                    และเตรียมตัวให้พร้อมก่อนเข้ารับการทดลองตามที่ระบุ
                  </p>
                )}
                {existing.status === "pending" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-2 text-xs"
                    onClick={() => setIsEditing(true)}
                  >
                    แก้ไขข้อมูลใบสมัคร
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Contact Card */}
            <Card className="border-border shadow-xs">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-semibold">ช่องทางการติดต่อ Admin</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5 pt-4 text-xs leading-relaxed">
                <p className="text-muted-foreground text-xs">
                  หากมีข้อสงสัยประการใดเกี่ยวกับการตอบรับ หรือความพร้อมในการเข้าร่วมโครงการวิจัย
                  สามารถติดต่อประสานงานโดยตรงกับนักวิจัย/Admin ได้ทางช่องทางนี้:
                </p>
                <div className="space-y-2 pt-3 border-t font-semibold">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-normal">Email:</span>
                    <a
                      href="mailto:protocol.ans.raw@gmail.com"
                      className="text-primary hover:underline font-mono text-xs"
                    >
                      protocol.ans.raw@gmail.com
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-normal">เบอร์โทร:</span>
                    <span className="font-mono text-xs">094-1239599</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {/* Appointments Card */}
            <Card className="border-border shadow-xs h-full flex flex-col">
              <CardHeader className="pb-3 border-b bg-muted/10">
                <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                  <Calendar className="size-4 text-primary" /> รอบเวลานัดหมายทำการทดลอง
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 flex-1">
                {mySessionsLoading ? (
                  <div className="flex items-center justify-center py-12 text-muted-foreground text-xs">
                    <Loader2 className="size-4 animate-spin mr-2" /> กำลังดึงตารางนัดหมาย…
                  </div>
                ) : mySessions && mySessions.length > 0 ? (
                  <div className="space-y-3">
                    {mySessions.map((session: any) => {
                      const dateStr = formatDateSafe(session.scheduled_at, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      });
                      const startTime = formatTimeSafe(session.scheduled_at, {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      const endTime = session.scheduled_end_time
                        ? formatTimeSafe(session.scheduled_end_time, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : formatTimeSafe(
                            new Date(session.scheduled_at || 0).getTime() + 3 * 60 * 60 * 1000,
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          );

                      return (
                        <div
                          key={session.id}
                          className="border p-4 rounded-xl space-y-2 bg-card shadow-xs relative overflow-hidden group hover:border-primary/45 transition"
                        >
                          <div className="flex items-center justify-between">
                            <Badge
                              className={cn(
                                "text-[10px] font-bold rounded",
                                session.status === "completed"
                                  ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                                  : session.status === "in_progress"
                                    ? "bg-blue-500 hover:bg-blue-600 text-white animate-pulse"
                                    : session.status === "cancelled"
                                      ? "bg-rose-500 hover:bg-rose-600 text-white"
                                      : "bg-amber-500 hover:bg-amber-600 text-white",
                              )}
                            >
                              {session.status === "completed"
                                ? "เสร็จสิ้นแล้ว"
                                : session.status === "in_progress"
                                  ? "กำลังทำการเก็บข้อมูล"
                                  : session.status === "cancelled"
                                    ? "ยกเลิกแล้ว"
                                    : "รอนัดหมายเข้าร่วม"}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              เซสชัน: รอบที่ {session.round_number || 1}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-foreground">{dateStr}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              เวลา:{" "}
                              <span className="font-semibold text-foreground font-mono">
                                {startTime} - {endTime} น.
                              </span>{" "}
                              (ใช้เวลาประมาณ 3 ชม.)
                            </p>
                          </div>
                          {session.notes && (
                            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-md italic">
                              หมายเหตุ: {session.notes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-16 text-muted-foreground h-full flex flex-col justify-center items-center">
                    <Calendar className="size-8 text-muted-foreground/35 mb-2" />
                    <p className="text-xs font-semibold text-foreground">
                      ยังไม่มีรอบการนัดหมายลงทะเบียนในระบบ
                    </p>
                    <p className="text-[10px] text-muted-foreground/80 mt-1 max-w-xs mx-auto">
                      Admin จะระบุวันนัดหมายและตารางเวลาหลังจากตรวจสอบใบสมัครเสร็จสิ้น
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex items-center justify-between border-b pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">ใบสมัครอาสาสมัครงานวิจัย</h1>
          <p className="text-sm text-muted-foreground">
            กรอกข้อมูล {totalSteps} ส่วน — ระบบจะตรวจสอบโควตาอัตโนมัติก่อนบันทึก
          </p>
          {existing && (
            <div className="pt-1 flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">สถานะ: {statusLabel(existing.status)}</Badge>
              {existing.status !== "pending" && (
                <span className="text-xs text-muted-foreground italic">
                  (ในระบบจริงจะถูกล็อกไม่ให้แก้ไขเมื่อสถานะไม่ใช่ 'รอพิจารณา')
                </span>
              )}
            </div>
          )}
        </div>
        {isEditing && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs shrink-0 cursor-pointer"
            onClick={() => setIsEditing(false)}
          >
            ยกเลิกการแก้ไข
          </Button>
        )}
      </header>

      <Stepper step={step} totalSteps={totalSteps} onStepClick={setStep} />

      <Card>
        <CardHeader>
          <CardTitle>{stepTitle(step)}</CardTitle>
          <CardDescription>{stepDescription(step)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 1 && <Step1 form={form} setForm={setForm} />}
          {step === 2 && <Step2 form={form} setForm={setForm} />}
          {step === 3 && <Step3 form={form} setForm={setForm} />}
          {step === 4 && <Step4 form={form} setForm={setForm} />}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="ghost" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
          <ArrowLeft className="size-4" /> ย้อนกลับ
        </Button>
        {step < totalSteps ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canProceed(step, form)}>
            ถัดไป <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button
            disabled={submitMutation.isPending || !!locked || !canProceed(step, form)}
            onClick={() => submitMutation.mutate()}
          >
            {submitMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {existing ? "อัปเดตข้อมูล" : "ส่งใบสมัคร"}
          </Button>
        )}
      </div>

      <Dialog
        open={showSuccessDialog}
        onOpenChange={(open) => {
          if (!open) handleAcknowledge();
        }}
      >
        <DialogContent className="max-w-md text-center p-8 space-y-4">
          <DialogHeader className="flex flex-col items-center">
            <div className="size-12 rounded-full bg-emerald-500/10 text-emerald-500 grid place-items-center mb-2">
              <CheckCircle2 className="size-8 animate-bounce" />
            </div>
            <DialogTitle className="text-xl font-semibold">ส่งข้อมูลเรียบร้อยแล้ว!</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-2">
              ทางเราได้รับข้อมูลใบสมัครและประวัติสุขภาพของคุณเข้าระบบเรียบร้อยแล้ว
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground leading-relaxed text-left space-y-2">
            <p className="font-medium text-foreground flex items-center gap-1.5">
              <Info className="size-4 text-primary" /> ขั้นตอนถัดไป:
            </p>
            <p>
              เจ้าหน้าที่/นักวิจัยจะทำการตรวจสอบประวัติสุขภาพและคุณสมบัติของท่านตามสถิติโควตาวิจัย
              และจะทำการติดต่อกลับเพื่อนัดหมายการทดลองในห้องปฏิบัติการ
              ผ่านช่องทางการติดต่อที่คุณได้แนบไว้ในระบบ (เบอร์โทรศัพท์ หรือ Social Media)
            </p>
            <p className="pt-2 text-xs italic text-muted-foreground/80 text-center">
              ขอขอบพระคุณอย่างยิ่งในความร่วมมือและสนับสนุนโครงการวิจัยในครั้งนี้
            </p>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button onClick={handleAcknowledge} className="w-full sm:w-auto px-8">
              รับทราบ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stepper({
  step,
  totalSteps,
  onStepClick,
}: {
  step: number;
  totalSteps: number;
  onStepClick?: (n: number) => void;
}) {
  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);
  return (
    <div className="flex items-center gap-2">
      {steps.map((n) => (
        <div key={n} className="flex items-center gap-2 flex-1">
          <button
            type="button"
            onClick={() => onStepClick?.(n)}
            disabled={!onStepClick}
            title={`ไปยังขั้นตอนที่ ${n}`}
            className={cn(
              "size-7 rounded-full grid place-items-center text-xs font-semibold border transition-all select-none",
              onStepClick ? "cursor-pointer hover:scale-110 active:scale-95" : "",
              step >= n
                ? "bg-primary text-primary-foreground border-primary shadow-xs"
                : "bg-card text-muted-foreground hover:bg-accent",
            )}
          >
            {step > n ? <CheckCircle2 className="size-4" /> : n}
          </button>
          {n < totalSteps && (
            <div className={cn("h-px flex-1", step > n ? "bg-primary" : "bg-border")} />
          )}
        </div>
      ))}
    </div>
  );
}

function stepTitle(s: number) {
  return ["ข้อมูลทั่วไป", "การติดต่อและเวลาว่าง", "ประวัติภูมิแพ้", "ความถี่อาการและการรักษา"][
    s - 1
  ];
}
function stepDescription(s: number) {
  return [
    "ชื่อ-นามสกุล เพศ อายุ น้ำหนัก ส่วนสูง",
    "เบอร์โทร ช่องทางติดต่อ และช่วงเวลาที่สะดวกเข้าร่วม",
    "ระบุประวัติภูมิแพ้ของคุณ",
    "ตอบให้ครบเพื่อให้ผู้ดูแลพิจารณานัดหมาย",
  ][s - 1];
}
function canProceed(step: number, f: FormState) {
  if (step === 1)
    return f.first_name && f.last_name && f.gender && f.age && f.weight_kg && f.height_cm;
  if (step === 2) return f.available_times.length > 0;
  if (step === 3)
    return (
      f.has_allergy !== null &&
      (!f.has_allergy || (f.allergy_diagnosed && f.allergy_symptoms.length > 0))
    );
  return true;
}
function statusLabel(s: string) {
  return (
    {
      pending: "รอพิจารณา",
      approved: "ได้รับการอนุมัติ",
      rejected: "ไม่ผ่าน",
      completed: "เสร็จสิ้นการเก็บข้อมูล",
    }[s] ?? s
  );
}

function Step1({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  const upd = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm({ ...form, [k]: v });
  const bmi = bmiCategory(Number(form.weight_kg), Number(form.height_cm));
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="md:col-span-1">
          <Field label="คำนำหน้า">
            <Select value={form.title} onValueChange={(v) => upd("title", v)}>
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
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="ชื่อ">
            <Input value={form.first_name} onChange={(e) => upd("first_name", e.target.value)} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="นามสกุล">
            <Input value={form.last_name} onChange={(e) => upd("last_name", e.target.value)} />
          </Field>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="ชื่อเล่น">
          <Input value={form.nickname} onChange={(e) => upd("nickname", e.target.value)} />
        </Field>
        <Field label="เพศ">
          <Select
            value={form.gender}
            onValueChange={(v) => upd("gender", v as FormState["gender"])}
          >
            <SelectTrigger>
              <SelectValue placeholder="เลือก" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">ชาย</SelectItem>
              <SelectItem value="female">หญิง</SelectItem>
              <SelectItem value="other">อื่น ๆ</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Field label="วันเกิด (ค.ศ.)">
          <Input
            type="date"
            value={form.birth_date}
            onChange={(e) => upd("birth_date", e.target.value)}
          />
        </Field>
        <Field label="อายุ (ปี)">
          <Input type="number" value={form.age} onChange={(e) => upd("age", e.target.value)} />
        </Field>
        <Field label="น้ำหนัก (kg)">
          <Input
            type="number"
            step="0.1"
            value={form.weight_kg}
            onChange={(e) => upd("weight_kg", e.target.value)}
          />
        </Field>
        <Field label="ส่วนสูง (cm)">
          <Input
            type="number"
            step="0.1"
            value={form.height_cm}
            onChange={(e) => upd("height_cm", e.target.value)}
          />
        </Field>
      </div>
      {bmi && (
        <div className="text-sm text-muted-foreground">
          ประเภท BMI: <Badge variant="secondary">{bmi}</Badge>
        </div>
      )}
    </>
  );
}

function Step2({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  const toggle = (v: AvailableTime) => {
    const exists = form.available_times.includes(v);
    setForm({
      ...form,
      available_times: exists
        ? form.available_times.filter((x) => x !== v)
        : [...form.available_times, v],
    });
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <Field label="เบอร์โทรศัพท์">
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="ช่องทางติดต่อ (FB/IG/Line)">
          <Input
            value={form.contact_channel}
            onChange={(e) => setForm({ ...form, contact_channel: e.target.value })}
          />
        </Field>
      </div>
      <Field label="ช่วงเวลาที่สะดวก (เลือกได้หลายข้อ)">
        <div className="grid grid-cols-2 gap-2">
          {AVAILABLE_TIMES.map((t) => (
            <label
              key={t.value}
              className="flex items-center gap-2 rounded-md border p-2.5 cursor-pointer hover:bg-accent/50"
            >
              <Checkbox
                checked={form.available_times.includes(t.value)}
                onCheckedChange={() => toggle(t.value)}
              />
              <span className="text-sm">{t.label}</span>
            </label>
          ))}
        </div>
      </Field>
    </>
  );
}

function Step3({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  const toggleSymptom = (s: string) => {
    const exists = form.allergy_symptoms.includes(s);
    setForm({
      ...form,
      allergy_symptoms: exists
        ? form.allergy_symptoms.filter((x) => x !== s)
        : [...form.allergy_symptoms, s],
    });
  };
  return (
    <>
      <Field label="คุณเป็นภูมิแพ้หรือไม่?">
        <RadioGroup
          value={form.has_allergy === null ? "" : form.has_allergy ? "yes" : "no"}
          onValueChange={(v) => setForm({ ...form, has_allergy: v === "yes" })}
          className="flex gap-6"
        >
          <label className="flex items-center gap-2">
            <RadioGroupItem value="yes" /> เป็น
          </label>
          <label className="flex items-center gap-2">
            <RadioGroupItem value="no" /> ไม่เป็น
          </label>
        </RadioGroup>
      </Field>
      {form.has_allergy && (
        <>
          <Field label="ได้รับการวินิจฉัยจากแพทย์หรือไม่">
            <RadioGroup
              value={form.allergy_diagnosed}
              onValueChange={(v) => setForm({ ...form, allergy_diagnosed: v })}
              className="flex gap-6"
            >
              <label className="flex items-center gap-2">
                <RadioGroupItem value="yes" /> ใช่
              </label>
              <label className="flex items-center gap-2">
                <RadioGroupItem value="no" /> ไม่ใช่
              </label>
              <label className="flex items-center gap-2">
                <RadioGroupItem value="unsure" /> ไม่แน่ใจ
              </label>
            </RadioGroup>
          </Field>
          <Field label="อาการเมื่อสัมผัสฝุ่น (เลือกได้หลายข้อ)">
            <div className="grid grid-cols-2 gap-2">
              {ALLERGY_SYMPTOMS.map((s) => (
                <label
                  key={s}
                  className="flex items-center gap-2 rounded-md border p-2.5 cursor-pointer hover:bg-accent/50"
                >
                  <Checkbox
                    checked={form.allergy_symptoms.includes(s)}
                    onCheckedChange={() => toggleSymptom(s)}
                  />
                  <span className="text-sm">{s}</span>
                </label>
              ))}
            </div>
          </Field>
          <Field label="โรคทางเดินหายใจอื่น (ถ้ามี)">
            <Textarea
              value={form.respiratory_disease}
              onChange={(e) => setForm({ ...form, respiratory_disease: e.target.value })}
              rows={2}
            />
          </Field>
        </>
      )}
      <Field label="การสูบบุหรี่">
        <RadioGroup
          value={form.smoking}
          onValueChange={(v) => setForm({ ...form, smoking: v })}
          className="flex gap-6"
        >
          <label className="flex items-center gap-2">
            <RadioGroupItem value="never" /> ไม่สูบ
          </label>
          <label className="flex items-center gap-2">
            <RadioGroupItem value="former" /> เคยสูบ
          </label>
          <label className="flex items-center gap-2">
            <RadioGroupItem value="current" /> สูบประจำ
          </label>
        </RadioGroup>
      </Field>
    </>
  );
}

function Step4({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  return (
    <>
      <Field label="ความบ่อยของอาการ">
        <Select
          value={form.symptom_frequency}
          onValueChange={(v) => setForm({ ...form, symptom_frequency: v })}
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
      </Field>
      <Field label="ผลกระทบต่อการใช้ชีวิต">
        <Textarea
          value={form.life_impact}
          onChange={(e) => setForm({ ...form, life_impact: e.target.value })}
          rows={3}
        />
      </Field>
      <Field label="การใช้ยาแก้แพ้">
        <Textarea
          value={form.antihistamine_use}
          onChange={(e) => setForm({ ...form, antihistamine_use: e.target.value })}
          rows={2}
        />
      </Field>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}
