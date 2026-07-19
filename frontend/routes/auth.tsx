import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Activity,
  Users,
  ClipboardList,
  ShieldAlert,
  Eye,
  EyeOff,
  ChevronRight,
  Shield,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { setMockSession } from "@/integrations/supabase/mock-client";
import { cn } from "@/lib/utils";
import { TransparentLogo } from "@/components/ui/TransparentLogo";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — SRM" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<"subject" | "admin" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [adminVerificationCode, setAdminVerificationCode] = useState("");
  const [showAdminVerifyCode, setShowAdminVerifyCode] = useState(false);
  const [studentId, setStudentId] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let loginEmail = email;
    let loginPassword = password;

    if (selectedRole === "subject") {
      const cleanId = studentId.trim();
      if (!/^\d{8}$/.test(cleanId)) {
        toast.error("กรุณากรอกรหัสนักศึกษาให้เป็นตัวเลข 8 หลัก");
        setLoading(false);
        return;
      }
      loginEmail = `${cleanId}@student.wu.ac.th`;
      loginPassword = cleanId;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword,
    });
    setLoading(false);
    if (error) toast.error(error.message);
    else navigate({ to: "/", replace: true });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let signupEmail = email;
    let signupPassword = password;

    // Enforce 8-digit validation for volunteer sign up
    if (selectedRole === "subject") {
      const cleanId = studentId.trim();
      if (!/^\d{8}$/.test(cleanId)) {
        toast.error("กรุณากรอกรหัสนักศึกษาให้เป็นตัวเลข 8 หลัก");
        setLoading(false);
        return;
      }
      signupEmail = `${cleanId}@student.wu.ac.th`;
      signupPassword = cleanId;
    }

    // Enforce organization verification for admin signup
    if (selectedRole === "admin") {
      const allowedCodes = ["67132670", "67100446"];
      if (!allowedCodes.includes(adminVerificationCode.trim())) {
        toast.error("รหัสยืนยันตน Admin ไม่ถูกต้อง คุณไม่มีสิทธิ์ลงทะเบียนในบทบาทนี้");
        setLoading(false);
        return;
      }
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: signupEmail,
      password: signupPassword,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: fullName,
          role: selectedRole || "subject",
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      toast.error(signUpError.message);
      return;
    }

    if (selectedRole === "subject") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: signupEmail,
        password: signupPassword,
      });
      setLoading(false);
      if (signInError) {
        toast.error("ลงทะเบียนสำเร็จแล้ว แต่ไม่สามารถล็อกอินอัตโนมัติได้: " + signInError.message);
        setIsSignUp(false);
      } else {
        toast.success("ลงทะเบียนสำเร็จและเข้าสู่ระบบเรียบร้อยแล้ว!");
        navigate({ to: "/", replace: true });
      }
    } else {
      setLoading(false);
      toast.success("ลงทะเบียนผู้ใช้งานสำเร็จ! กรุณายืนยันอีเมล (ถ้ามี) แล้วเข้าสู่ระบบ");
      setIsSignUp(false);
    }
  };

  if (selectedRole === null) {
    return (
      <>
        {/* Mobile / Tablet Vertical View (<1024px) */}
        <div className="block lg:hidden min-h-screen bg-palette-gradient text-white px-5 sm:px-8 pt-8 pb-16 sm:pb-20 flex flex-col justify-between overflow-x-hidden relative font-sans">
          <style>{`
            @keyframes ekgPulse {
              0% {
                stroke-dashoffset: 600;
              }
              100% {
                stroke-dashoffset: 0;
              }
            }
            .ekg-line {
              stroke-dasharray: 100 20;
              animation: ekgPulse 8s linear infinite;
            }
          `}</style>

          {/* Top / Hero Section */}
          <div className="flex-1 flex flex-col justify-center items-center text-center space-y-6 z-10 max-w-md mx-auto w-full">
            <div className="flex justify-center animate-in zoom-in-95 duration-500">
              <TransparentLogo
                src="/logo-white.jpg"
                alt="SubTrack Logo"
                className="size-28 object-contain filter drop-shadow-[0_4px_12px_rgba(255,255,255,0.08)]"
              />
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-white">SubTrack</h1>
              <div className="flex items-center gap-3 w-36 mx-auto opacity-30">
                <div className="h-[1px] bg-white flex-1" />
                <div className="size-1.5 rounded-full bg-white" />
                <div className="h-[1px] bg-white flex-1" />
              </div>
              <p className="text-white/90 text-xs leading-relaxed px-4 font-light">
                ระบบนี้ใช้สำหรับจัดเก็บและบริหารจัดการข้อมูลอาสาสมัคร ข้อมูลการตรวจวัด
                และข้อมูลที่เกี่ยวข้องกับโครงการวิจัยในมนุษย์
              </p>
            </div>

            {/* Middle / Desktop-style Privacy Note Section */}
            <div className="w-full p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-xs text-white/90 leading-relaxed font-normal text-left flex items-start gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ShieldAlert className="size-4 shrink-0 mt-0.5 text-white" />
              <div>
                <span className="font-semibold block mb-0.5 text-white">หมายเหตุ</span>
                ข้อมูลทั้งหมดที่จัดเก็บในระบบนี้ใช้เพื่อวัตถุประสงค์ของโครงการวิจัยเท่านั้น
                โดยจะได้รับการเก็บรักษาเป็นความลับ การเข้าถึงข้อมูลจำกัดเฉพาะผู้ได้รับอนุญาต
                และจะไม่มีการเปิดเผยข้อมูลส่วนบุคคลแก่บุคคลภายนอกโดยไม่ได้รับความยินยอมจากเจ้าของข้อมูลหรือเป็นไปตามที่กฎหมายกำหนด
              </div>
            </div>
          </div>

          {/* Animated pulse line background directly above the "เลือกประเภทการใช้งาน" header */}
          <div className="w-full h-16 relative flex items-center justify-center opacity-40 my-4 pointer-events-none select-none">
            <svg
              className="w-full h-full text-white"
              viewBox="0 0 400 250"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                className="ekg-line"
                d="M0,125 L100,125 Q110,125 115,115 T125,125 L135,125 L145,70 L155,190 L165,110 L175,135 L185,125 Q200,125 210,105 T225,125 L400,125"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Bottom / Role Selection Section */}
          <div className="space-y-4 max-w-md mx-auto w-full z-10">
            <h3 className="text-center font-bold text-sm text-white tracking-wide">
              เลือกประเภทการใช้งาน
            </h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSelectedRole("subject")}
                className="w-full h-16 rounded-[22px] bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/20 transition flex items-center px-5 gap-4 group cursor-pointer shadow-xs active:scale-[0.98] duration-150 text-white"
              >
                <div className="size-10 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0">
                  <Users className="size-5" />
                </div>
                <span className="font-bold text-sm text-white">อาสาสมัคร</span>
                <ChevronRight className="size-5 text-white/70 ml-auto group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole("admin")}
                className="w-full h-16 rounded-[22px] bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/20 transition flex items-center px-5 gap-4 group cursor-pointer shadow-xs active:scale-[0.98] duration-150 text-white"
              >
                <div className="size-10 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0">
                  <ClipboardList className="size-5" />
                </div>
                <span className="font-bold text-sm text-white">Admin</span>
                <ChevronRight className="size-5 text-white/70 ml-auto group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop / Large Screen View (>=1024px) */}
        <div className="hidden lg:grid min-h-screen grid-cols-2 bg-transparent animate-fade-in">
          <div className="hidden lg:flex flex-col justify-between p-10 bg-palette-gradient text-white">
            <div />

            <div className="flex-1 flex flex-col justify-center items-center text-center space-y-5 max-w-md mx-auto my-4">
              <TransparentLogo
                src="/logo-white.jpg"
                alt="SubTrack Logo"
                className="size-32 object-contain animate-in zoom-in-95 duration-500 filter drop-shadow-[0_4px_12px_rgba(255,255,255,0.08)]"
              />
              <div className="space-y-4">
                <h1 className="text-2xl font-bold tracking-tight leading-snug">SubTrack</h1>
                <p className="text-white/90 text-xs leading-relaxed font-light">
                  ระบบนี้ใช้สำหรับจัดเก็บและบริหารจัดการข้อมูลอาสาสมัคร ข้อมูลการตรวจวัด
                  และข้อมูลที่เกี่ยวข้องกับโครงการวิจัยในมนุษย์
                </p>
                <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-xs text-white/90 leading-relaxed font-normal text-left flex items-start gap-2.5">
                  <ShieldAlert className="size-4 shrink-0 mt-0.5 text-white/90" />
                  <div>
                    <span className="font-semibold block mb-0.5 text-white">หมายเหตุ</span>
                    ข้อมูลทั้งหมดที่จัดเก็บในระบบนี้ใช้เพื่อวัตถุประสงค์ของโครงการวิจัยเท่านั้น
                    โดยจะได้รับการเก็บรักษาเป็นความลับ การเข้าถึงข้อมูลจำกัดเฉพาะผู้ได้รับอนุญาต
                    และจะไม่มีการเปิดเผยข้อมูลส่วนบุคคลแก่บุคคลภายนอกโดยไม่ได้รับความยินยอมจากเจ้าของข้อมูลหรือเป็นไปตามที่กฎหมายกำหนด
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/15 pt-5 space-y-2.5 text-center">
              <div className="space-y-0.5">
                <div className="text-[10px] text-white/60 font-semibold tracking-wider uppercase">
                  ผู้พัฒนาโครงการ
                </div>
                <div className="text-xs font-medium text-white/90">
                  Phichaya Muhamad &bull; Natthanicha Hinhan
                </div>
              </div>
              <div className="text-[10px] text-white/70 leading-relaxed">
                นักศึกษาชั้นปีที่ 3 &bull; สาขาวิชาเทคโนโลยีดิจิทัลทางการแพทย์
                <br />
                สำนักสารสนเทศศาสตร์ มหาวิทยาลัยวลัยลักษณ์
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center p-6">
            <Card className="w-full max-w-md border-border/60 shadow-md p-6 space-y-6">
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <span className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent animate-in zoom-in duration-300">
                    SubTrack
                  </span>
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    เลือกประเภทการเข้าใช้งาน
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    กรุณาเลือกสถานะบัญชีเพื่อเข้าสู่ระบบงานวิจัย
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedRole("subject")}
                  className="w-full text-left p-4 rounded-xl border border-border/70 bg-card hover:bg-primary/5 hover:border-primary/50 transition duration-300 flex items-start gap-4 group cursor-pointer"
                >
                  <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0 group-hover:scale-105 transition duration-300">
                    <Users className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition">
                      อาสาสมัคร
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      ลงทะเบียน ตรวจสอบสถานะใบสมัคร และตารางนัดหมาย
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole("admin")}
                  className="w-full text-left p-4 rounded-xl border border-border/70 bg-card hover:bg-primary/5 hover:border-primary/50 transition duration-300 flex items-start gap-4 group cursor-pointer"
                >
                  <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0 group-hover:scale-105 transition duration-300">
                    <ClipboardList className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition">
                      Admin
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      จัดการแฟ้มประวัติอาสาสมัคร ควบคุมโควตา และนัดหมายเก็บข้อมูล
                    </p>
                  </div>
                </button>
              </div>
            </Card>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-transparent animate-fade-in">
      <div className="hidden lg:flex flex-col justify-between p-10 bg-palette-gradient text-white">
        <div />

        <div className="flex-1 flex flex-col justify-center items-center text-center space-y-5 max-w-md mx-auto my-4">
          <TransparentLogo
            src="/logo-white.jpg"
            alt="SubTrack Logo"
            className="size-32 object-contain animate-in zoom-in-95 duration-500 filter drop-shadow-[0_4px_12px_rgba(255,255,255,0.08)]"
          />
          <div className="space-y-4">
            <h1 className="text-2xl font-bold tracking-tight leading-snug">SubTrack</h1>
            <p className="text-white/90 text-xs leading-relaxed font-light">
              ระบบนี้ใช้สำหรับจัดเก็บและบริหารจัดการข้อมูลอาสาสมัคร ข้อมูลการตรวจวัด
              และข้อมูลที่เกี่ยวข้องกับโครงการวิจัยในมนุษย์
            </p>
            <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-xs text-white/90 leading-relaxed font-normal text-left flex items-start gap-2.5">
              <ShieldAlert className="size-4 shrink-0 mt-0.5 text-white/90" />
              <div>
                <span className="font-semibold block mb-0.5 text-white">หมายเหตุ</span>
                ข้อมูลทั้งหมดที่จัดเก็บในระบบนี้ใช้เพื่อวัตถุประสงค์ของโครงการวิจัยเท่านั้น
                โดยจะได้รับการเก็บรักษาเป็นความลับ การเข้าถึงข้อมูลจำกัดเฉพาะผู้ได้รับอนุญาต
                และจะไม่มีการเปิดเผยข้อมูลส่วนบุคคลแก่บุคคลภายนอกโดยไม่ได้รับความยินยอมจากเจ้าของข้อมูลหรือเป็นไปตามที่กฎหมายกำหนด
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/15 pt-5 space-y-2.5 text-center">
          <div className="space-y-0.5">
            <div className="text-[10px] text-white/60 font-semibold tracking-wider uppercase">
              ผู้พัฒนาโครงการ
            </div>
            <div className="text-xs font-medium text-white/90">
              Phichaya Muhamad &bull; Natthanicha Hinhan
            </div>
          </div>
          <div className="text-[10px] text-white/70 leading-relaxed">
            นักศึกษาชั้นปีที่ 3 &bull; สาขาวิชาเทคโนโลยีดิจิทัลทางการแพทย์
            <br />
            สำนักสารสนเทศศาสตร์ มหาวิทยาลัยวลัยลักษณ์
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md border-border/60 shadow-md animate-in fade-in zoom-in-95 duration-200">
          <CardHeader className="pb-4">
            <button
              onClick={() => setSelectedRole(null)}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2 cursor-pointer transition"
            >
              ← กลับไปเลือกสถานะ
            </button>
            <div className="flex justify-center mb-4">
              <span className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                SubTrack
              </span>
            </div>
            <CardTitle className="text-xl font-bold text-foreground">
              {isSignUp ? "ลงทะเบียน" : "เข้าสู่ระบบ"} -{" "}
              {selectedRole === "admin" ? "Admin" : "อาสาสมัคร"}
            </CardTitle>
            <CardDescription className="text-xs">
              {isSignUp
                ? "กรอกข้อมูลเพื่อลงทะเบียนเข้าสู่ระบบ"
                : "กรอกข้อมูลบัญชีเพื่อเข้าใช้งานระบบ"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin" onValueChange={(v) => setIsSignUp(v === "signup")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin" className="text-xs">
                  เข้าสู่ระบบ
                </TabsTrigger>
                <TabsTrigger value="signup" className="text-xs">
                  ลงทะเบียน
                </TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form onSubmit={signIn} className="space-y-3.5 mt-4">
                  {selectedRole === "subject" ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="si-studentid" className="text-xs">
                        รหัสนักศึกษา (8 หลัก)
                      </Label>
                      <Input
                        id="si-studentid"
                        name="si-studentid"
                        type="text"
                        inputMode="numeric"
                        pattern="\d*"
                        autoComplete="off"
                        data-1p-ignore
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="กรอกรหัสนักศึกษา 8 หลักของคุณ"
                        maxLength={8}
                        required
                      />
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="si-email" className="text-xs">
                          อีเมล
                        </Label>
                        <Input
                          id="si-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="กรอกอีเมลของคุณ"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="si-pw" className="text-xs">
                          รหัสผ่าน
                        </Label>
                        <div className="relative">
                          <Input
                            id="si-pw"
                            type={showSignInPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="กรอกรหัสผ่านของคุณ"
                            required
                            className="pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignInPassword(!showSignInPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center h-8 w-8"
                          >
                            {showSignInPassword ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                  <Button type="submit" className="w-full mt-2" disabled={loading}>
                    เข้าสู่ระบบ
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={signUp} className="space-y-3.5 mt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="su-name" className="text-xs">
                      ชื่อ-นามสกุล
                    </Label>
                    <Input
                      id="su-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  {selectedRole === "subject" ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="su-studentid" className="text-xs">
                        รหัสนักศึกษา (8 หลัก)
                      </Label>
                      <Input
                        id="su-studentid"
                        name="su-studentid"
                        type="text"
                        inputMode="numeric"
                        pattern="\d*"
                        autoComplete="off"
                        data-1p-ignore
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="กรอกรหัสนักศึกษา 8 หลักเพื่อลงทะเบียน"
                        maxLength={8}
                        required
                      />
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="su-email" className="text-xs">
                          อีเมล
                        </Label>
                        <Input
                          id="su-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="su-pw" className="text-xs">
                          รหัสผ่าน (รหัสผ่านตั้งเองอย่างน้อย 6 ตัว)
                        </Label>
                        <div className="relative">
                          <Input
                            id="su-pw"
                            type={showSignUpPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            placeholder="กำหนดรหัสผ่านของคุณ"
                            className="pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center h-8 w-8"
                          >
                            {showSignUpPassword ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {selectedRole === "admin" && (
                        <div className="space-y-1.5">
                          <Label htmlFor="su-verify" className="text-xs">
                            รหัสยืนยันตน Admin (รหัสนักศึกษาผู้มีสิทธิ์)
                          </Label>
                          <div className="relative">
                            <Input
                              id="su-verify"
                              type={showAdminVerifyCode ? "text" : "password"}
                              value={adminVerificationCode}
                              onChange={(e) => setAdminVerificationCode(e.target.value)}
                              required
                              placeholder="กรอกรหัสนักศึกษา 8 หลักเพื่อยืนยันสิทธิ์"
                              className="pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowAdminVerifyCode(!showAdminVerifyCode)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center h-8 w-8"
                            >
                              {showAdminVerifyCode ? (
                                <EyeOff className="size-4" />
                              ) : (
                                <Eye className="size-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <Button type="submit" className="w-full" disabled={loading}>
                    ลงทะเบียน
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
