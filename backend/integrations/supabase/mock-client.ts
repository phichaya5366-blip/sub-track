import type { User, Session } from "@supabase/supabase-js";

// Check if mock mode is active
export function isMockActive(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("srm_mock_session") !== null;
}

// Set or clear mock role
export function setMockSession(role: "admin" | "subject" | null) {
  if (typeof window === "undefined") return;
  if (role) {
    const session = {
      access_token: "mock-token",
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: "mock-refresh-token",
      user: {
        id: role === "admin" ? "mock-admin-id" : "mock-subject-id",
        email: role === "admin" ? "admin@srm.com" : "subject@srm.com",
        user_metadata: {
          full_name: role === "admin" ? "ผู้ดูแลระบบ (Demo Admin)" : "อาสาสมัคร (Demo Subject)",
        },
        role: "authenticated",
        aud: "authenticated",
        created_at: new Date().toISOString(),
      } as any,
    };
    localStorage.setItem("srm_mock_session", JSON.stringify(session));
    localStorage.setItem("srm_mock_role", role);
  } else {
    localStorage.removeItem("srm_mock_session");
    localStorage.removeItem("srm_mock_role");
  }
  // Dispatch a storage event or refresh page to update state
  window.dispatchEvent(new Event("storage"));
  window.location.reload();
}

// Get the mock database
export function getMockDb() {
  if (typeof window === "undefined") return {};
  const data = localStorage.getItem("srm_mock_db");
  if (data) {
    const db = JSON.parse(data);
    // Force-update the mock session date to today so the user sees it immediately!
    if (db.lab_sessions && db.lab_sessions[0] && db.lab_sessions[0].id === "sess-1") {
      const sess = db.lab_sessions[0];
      const sessDate = new Date(sess.scheduled_at);
      const today = new Date();
      if (sessDate.toDateString() !== today.toDateString() && sess.status === "scheduled") {
        sess.scheduled_at = today.toISOString();
        localStorage.setItem("srm_mock_db", JSON.stringify(db));
      }
    }
    // Also make sure sub-1 is approved in existing local storage
    if (db.subjects && db.subjects[0] && db.subjects[0].id === "sub-1") {
      let updated = false;
      if (db.subjects[0].status === "pending") {
        db.subjects[0].status = "approved";
        updated = true;
      }
      if (!db.subjects[0].subject_type) {
        db.subjects[0].subject_type = "internal";
        db.subjects[0].subject_code = "S01";
        updated = true;
      }
      if (db.subjects[2] && db.subjects[2].id === "sub-3" && !db.subjects[2].subject_type) {
        db.subjects[2].subject_type = "external";
        db.subjects[2].subject_code = "S02";
        updated = true;
      }
      if (updated) {
        localStorage.setItem("srm_mock_db", JSON.stringify(db));
      }
    }
    return db;
  }

  // Default seed data
  const defaultDb: Record<string, any[]> = {
    user_roles: [
      { id: "r1", user_id: "mock-admin-id", role: "admin", created_at: new Date().toISOString() },
      {
        id: "r2",
        user_id: "mock-subject-id",
        role: "subject",
        created_at: new Date().toISOString(),
      },
    ],
    profiles: [
      {
        id: "mock-admin-id",
        full_name: "ผู้ดูแลระบบ (Demo Admin)",
        email: "admin@srm.com",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "mock-subject-id",
        full_name: "อาสาสมัคร (Demo Subject)",
        email: "subject@srm.com",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    quota_config: [
      {
        id: "q1",
        gender: "male",
        bmi_category: "underweight",
        allergy_group: "allergic",
        target_count: 3,
      },
      {
        id: "q2",
        gender: "male",
        bmi_category: "underweight",
        allergy_group: "non_allergic",
        target_count: 3,
      },
      {
        id: "q3",
        gender: "male",
        bmi_category: "normal",
        allergy_group: "allergic",
        target_count: 5,
      },
      {
        id: "q4",
        gender: "male",
        bmi_category: "normal",
        allergy_group: "non_allergic",
        target_count: 5,
      },
      {
        id: "q5",
        gender: "male",
        bmi_category: "overweight",
        allergy_group: "allergic",
        target_count: 3,
      },
      {
        id: "q6",
        gender: "male",
        bmi_category: "overweight",
        allergy_group: "non_allergic",
        target_count: 3,
      },
      {
        id: "q7",
        gender: "female",
        bmi_category: "underweight",
        allergy_group: "allergic",
        target_count: 3,
      },
      {
        id: "q8",
        gender: "female",
        bmi_category: "underweight",
        allergy_group: "non_allergic",
        target_count: 3,
      },
      {
        id: "q9",
        gender: "female",
        bmi_category: "normal",
        allergy_group: "allergic",
        target_count: 5,
      },
      {
        id: "q10",
        gender: "female",
        bmi_category: "normal",
        allergy_group: "non_allergic",
        target_count: 5,
      },
      {
        id: "q11",
        gender: "female",
        bmi_category: "overweight",
        allergy_group: "allergic",
        target_count: 3,
      },
      {
        id: "q12",
        gender: "female",
        bmi_category: "overweight",
        allergy_group: "non_allergic",
        target_count: 3,
      },
    ],
    subjects: [
      {
        id: "sub-1",
        user_id: "mock-subject-id",
        first_name: "กิตติพงษ์",
        last_name: "มีสุข",
        nickname: "กิต",
        gender: "male",
        age: 24,
        weight_kg: 62.5,
        height_cm: 172.0,
        bmi: 21.13,
        bmi_category: "normal",
        phone: "0812345678",
        contact_channel: "Line: kit_meesook",
        available_times: ["weekday_morning", "weekend_afternoon"],
        has_allergy: true,
        allergy_diagnosed: "yes",
        allergy_symptoms: ["คันจมูก/จาม", "คันตา/น้ำตาไหล"],
        respiratory_disease: "หอบหืดวัยเด็ก",
        smoking: "never",
        symptom_frequency: "weekly",
        life_impact: "รบกวนการนอนหลับสัปดาห์ละ 1-2 ครั้ง",
        antihistamine_use: "ทานยาแก้แพ้ CPM เวลาอาการกำเริบ",
        allergy_group: "allergic",
        status: "approved",
        subject_code: "S01",
        subject_type: "internal",
        notes: "ยืนยันวันเข้าแล็บรอบแรกแล้ว",
        created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: "sub-2",
        user_id: null,
        first_name: "ชลิดา",
        last_name: "รักดี",
        nickname: "แนน",
        gender: "female",
        age: 29,
        weight_kg: 48.0,
        height_cm: 158.0,
        bmi: 19.23,
        bmi_category: "normal",
        phone: "0898765432",
        contact_channel: "FB: Chalida Nan",
        available_times: ["weekend_morning"],
        has_allergy: false,
        allergy_diagnosed: null,
        allergy_symptoms: [],
        respiratory_disease: null,
        smoking: "never",
        symptom_frequency: "none",
        life_impact: null,
        antihistamine_use: null,
        allergy_group: "non_allergic",
        status: "pending",
        subject_code: null,
        subject_type: null,
        notes: "เพิ่งส่งใบสมัครเข้ามารอตรวจสอบคุณสมบัติ",
        created_at: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: "sub-3",
        user_id: null,
        first_name: "อรรถพล",
        last_name: "ทองแท้",
        nickname: "เอ็ม",
        gender: "male",
        age: 35,
        weight_kg: 85.0,
        height_cm: 175.0,
        bmi: 27.76,
        bmi_category: "overweight",
        phone: "0865551234",
        contact_channel: "Line: m_atthaphol",
        available_times: ["weekday_afternoon"],
        has_allergy: true,
        allergy_diagnosed: "no",
        allergy_symptoms: ["ผื่นคันตามผิวหนัง"],
        respiratory_disease: null,
        smoking: "current",
        symptom_frequency: "daily",
        life_impact: "คันตามตัวเวลาร้อนหรือโดนฝุ่น",
        antihistamine_use: "ซื้อยาแก้แพ้ลอราทาดีนทานเอง",
        allergy_group: "allergic",
        status: "completed",
        subject_code: "S02",
        subject_type: "external",
        notes: "เก็บข้อมูลครบ 4 เซสชันเรียบร้อยแล้ว",
        created_at: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      },
    ],
    vitals: [
      {
        id: "v-1",
        subject_id: "sub-1",
        weight_kg: 62.5,
        height_cm: 172.0,
        bp_systolic: 120,
        bp_diastolic: 80,
        recorded_by: "mock-admin-id",
        recorded_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: "v-2",
        subject_id: "sub-3",
        weight_kg: 85.0,
        height_cm: 175.0,
        bp_systolic: 135,
        bp_diastolic: 88,
        recorded_by: "mock-admin-id",
        recorded_at: new Date(Date.now() - 9 * 24 * 3600 * 1000).toISOString(),
      },
    ],
    lab_sessions: [
      {
        id: "sess-1",
        subject_id: "sub-1",
        scheduled_at: new Date().toISOString(),
        status: "scheduled",
        pre_check: { temp: 36.6, heart_rate: 72 },
        section1: {},
        section2: {},
        section3: {},
        section4: {},
        post_eval: {},
        notes: "เซสชันเปิดรับสัญญาณชีพและการทดสอบความไวฝุ่น",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
  };

  localStorage.setItem("srm_mock_db", JSON.stringify(defaultDb));
  return defaultDb;
}

export function saveMockDb(db: any) {
  if (typeof window === "undefined") return;
  localStorage.setItem("srm_mock_db", JSON.stringify(db));
}

// Chain builder to mock Supabase query builder
class MockChainBuilder {
  private table: string;
  private operation: "select" | "insert" | "update" | "delete" = "select";
  private selectColumns: string = "*";
  private filterField: string | null = null;
  private filterValue: any = null;
  private orderField: string | null = null;
  private orderAsc: boolean = true;
  private payload: any = null;

  constructor(table: string) {
    this.table = table;
  }

  select(columns: string = "*") {
    this.operation = "select";
    this.selectColumns = columns;
    return this;
  }

  insert(payload: any) {
    this.operation = "insert";
    this.payload = payload;
    return this;
  }

  update(payload: any) {
    this.operation = "update";
    this.payload = payload;
    return this;
  }

  delete() {
    this.operation = "delete";
    return this;
  }

  eq(column: string, value: any) {
    this.filterField = column;
    this.filterValue = value;
    return this;
  }

  maybeSingle() {
    // maybeSingle returns single object or null
    const originalThen = this.then.bind(this);
    this.then = async (onfulfilled) => {
      const result = await originalThen();
      if (result.data && Array.isArray(result.data)) {
        result.data = result.data.length > 0 ? result.data[0] : null;
      }
      return onfulfilled ? onfulfilled(result) : result;
    };
    return this;
  }

  single() {
    const originalThen = this.then.bind(this);
    this.then = async (onfulfilled) => {
      const result = await originalThen();
      if (result.data && Array.isArray(result.data)) {
        result.data = result.data.length > 0 ? result.data[0] : null;
      }
      return onfulfilled ? onfulfilled(result) : result;
    };
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderField = column;
    this.orderAsc = options?.ascending ?? true;
    return this;
  }

  async then(onfulfilled?: (value: any) => any) {
    try {
      const data = await this.execute();
      const result = { data, error: null };
      return onfulfilled ? onfulfilled(result) : result;
    } catch (error: any) {
      const result = { data: null, error: { message: error.message } };
      return onfulfilled ? onfulfilled(result) : result;
    }
  }

  private async execute() {
    const db = getMockDb();

    if (this.operation === "select") {
      let list = db[this.table] || [];

      // Filter
      if (this.filterField && this.filterValue !== null) {
        list = list.filter((item: any) => item[this.filterField!] === this.filterValue);
      }

      // Order
      if (this.orderField) {
        list = [...list].sort((a: any, b: any) => {
          const valA = a[this.orderField!];
          const valB = b[this.orderField!];
          if (valA < valB) return this.orderAsc ? -1 : 1;
          if (valA > valB) return this.orderAsc ? 1 : -1;
          return 0;
        });
      }

      // Special mock table view: quota_summary
      if (this.table === "quota_summary") {
        const subjects = db["subjects"] || [];
        const configs = db["quota_config"] || [];
        return configs.map((q: any) => {
          const currentCount = subjects.filter(
            (s: any) =>
              s.gender === q.gender &&
              s.bmi_category === q.bmi_category &&
              s.allergy_group === q.allergy_group &&
              (s.status === "approved" || s.status === "completed") &&
              s.subject_type !== "reserve",
          ).length;
          return {
            ...q,
            current_count: currentCount,
          };
        });
      }

      if (this.table === "subjects") {
        const vitals = db["vitals"] || [];
        const lab_sessions = db["lab_sessions"] || [];
        const health_env_surveys = db["health_env_surveys"] || [];
        list = list.map((subject: any) => ({
          ...subject,
          vitals: vitals.filter((v: any) => v.subject_id === subject.id),
          lab_sessions: lab_sessions.filter((l: any) => l.subject_id === subject.id),
          health_env_surveys: health_env_surveys.filter((h: any) => h.subject_id === subject.id),
        }));
      }

      if (this.table === "lab_sessions") {
        const subjects = db["subjects"] || [];
        const vitals = db["vitals"] || [];
        const health_env_surveys = db["health_env_surveys"] || [];
        list = list.map((session: any) => {
          const sub = subjects.find((s: any) => s.id === session.subject_id);
          const subWithJoins = sub
            ? {
                ...sub,
                vitals: vitals.filter((v: any) => v.subject_id === sub.id),
                health_env_surveys: health_env_surveys.filter((h: any) => h.subject_id === sub.id),
              }
            : null;
          return {
            ...session,
            subjects: subWithJoins,
          };
        });
      }

      return list;
    }

    if (this.operation === "insert") {
      const list = db[this.table] || [];
      const newItems = Array.isArray(this.payload) ? this.payload : [this.payload];

      const inserted = newItems.map((item: any) => {
        const withId = {
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item,
        };

        if (this.table === "subjects") {
          const w = Number(withId.weight_kg);
          const h = Number(withId.height_cm);
          const bmi = w / ((h / 100) * (h / 100));
          withId.bmi = bmi;
          withId.bmi_category = bmi < 18.5 ? "underweight" : bmi < 25 ? "normal" : "overweight";
          withId.allergy_group = withId.has_allergy ? "allergic" : "non_allergic";
        }

        return withId;
      });

      db[this.table] = [...list, ...inserted];
      saveMockDb(db);
      return Array.isArray(this.payload) ? inserted : inserted[0];
    }

    if (this.operation === "update") {
      const list = db[this.table] || [];
      const updatedList = list.map((item: any) => {
        if (this.filterField && item[this.filterField] === this.filterValue) {
          const updated = {
            ...item,
            ...this.payload,
            updated_at: new Date().toISOString(),
          };

          if (
            this.table === "subjects" &&
            (this.payload.weight_kg !== undefined || this.payload.height_cm !== undefined)
          ) {
            const w = Number(updated.weight_kg);
            const h = Number(updated.height_cm);
            const bmi = w / ((h / 100) * (h / 100));
            updated.bmi = bmi;
            updated.bmi_category = bmi < 18.5 ? "underweight" : bmi < 25 ? "normal" : "overweight";
          }
          if (this.table === "subjects" && this.payload.has_allergy !== undefined) {
            updated.allergy_group = updated.has_allergy ? "allergic" : "non_allergic";
          }

          return updated;
        }
        return item;
      });

      db[this.table] = updatedList;
      saveMockDb(db);
      return updatedList;
    }

    if (this.operation === "delete") {
      const list = db[this.table] || [];
      let updatedList = list;
      if (this.filterField && this.filterValue !== null) {
        updatedList = list.filter((item: any) => item[this.filterField!] !== this.filterValue);
      } else {
        updatedList = [];
      }
      db[this.table] = updatedList;
      saveMockDb(db);
      return updatedList;
    }

    return null;
  }
}

// The mock Supabase client
const authListeners = new Set<(event: string, session: Session | null) => void>();

export function getMockClient() {
  const getSession = (): Session | null => {
    const sessStr = localStorage.getItem("srm_mock_session");
    if (!sessStr) return null;
    return JSON.parse(sessStr);
  };

  return {
    auth: {
      async getSession() {
        return { data: { session: getSession() }, error: null };
      },
      async getUser() {
        const session = getSession();
        return { data: { user: session?.user ?? null }, error: null };
      },
      async signInWithPassword({ email }: { email: string }) {
        // Auto sign in as admin if email starts with admin, else subject
        const role = email.toLowerCase().includes("admin") ? "admin" : "subject";
        setMockSession(role);
        return { data: { user: getSession()?.user, session: getSession() }, error: null };
      },
      async signUp({ email, options }: { email: string; options?: any }) {
        const role = options?.data?.role || "subject"; // Resolve from metadata
        setMockSession(role);
        return { data: { user: getSession()?.user, session: getSession() }, error: null };
      },
      async signOut() {
        setMockSession(null);
        authListeners.forEach((listener) => listener("SIGNED_OUT", null));
        return { error: null };
      },
      onAuthStateChange(callback: (event: string, session: Session | null) => void) {
        authListeners.add(callback);
        // Call immediately with current session
        setTimeout(() => callback("SIGNED_IN", getSession()), 0);
        return {
          data: {
            subscription: {
              unsubscribe() {
                authListeners.delete(callback);
              },
            },
          },
        };
      },
    },
    from(table: string) {
      return new MockChainBuilder(table);
    },
    async rpc(fn: string, args: any) {
      if (fn === "check_quota_available") {
        const db = getMockDb();
        const { _gender, _bmi_cat, _allergy } = args;
        const targetConfig = db.quota_config?.find(
          (q: any) =>
            q.gender === _gender && q.bmi_category === _bmi_cat && q.allergy_group === _allergy,
        );
        const targetCount = targetConfig ? targetConfig.target_count : 0;

        const currentCount =
          db.subjects?.filter(
            (s: any) =>
              s.gender === _gender &&
              s.bmi_category === _bmi_cat &&
              s.allergy_group === _allergy &&
              (s.status === "approved" || s.status === "completed"),
          ).length ?? 0;

        return { data: currentCount < targetCount, error: null };
      }
      return { data: null, error: null };
    },
  } as any;
}
