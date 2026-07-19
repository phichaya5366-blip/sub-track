
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin', 'subject');
CREATE TYPE public.gender_t AS ENUM ('male', 'female', 'other');
CREATE TYPE public.bmi_cat_t AS ENUM ('underweight', 'normal', 'overweight');
CREATE TYPE public.allergy_group_t AS ENUM ('allergic', 'non_allergic');
CREATE TYPE public.subject_status_t AS ENUM ('pending', 'approved', 'rejected', 'completed');
CREATE TYPE public.session_status_t AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- ============ AUTO PROFILE + DEFAULT ROLE ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'subject');
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ UPDATED_AT TRIGGER ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ SUBJECTS ============
CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject_code TEXT UNIQUE,
  -- Section 1
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  nickname TEXT,
  gender public.gender_t NOT NULL,
  age INT NOT NULL CHECK (age > 0 AND age < 120),
  weight_kg NUMERIC(5,2) NOT NULL,
  height_cm NUMERIC(5,2) NOT NULL,
  bmi NUMERIC(5,2) GENERATED ALWAYS AS (weight_kg / NULLIF((height_cm/100.0)*(height_cm/100.0), 0)) STORED,
  bmi_category public.bmi_cat_t,
  -- Section 2
  phone TEXT,
  contact_channel TEXT,
  available_times JSONB DEFAULT '[]'::jsonb,
  -- Section 3
  has_allergy BOOLEAN NOT NULL DEFAULT false,
  allergy_diagnosed TEXT,
  allergy_symptoms JSONB DEFAULT '[]'::jsonb,
  respiratory_disease TEXT,
  smoking TEXT,
  -- Section 4
  symptom_frequency TEXT,
  life_impact TEXT,
  antihistamine_use TEXT,
  -- meta
  allergy_group public.allergy_group_t GENERATED ALWAYS AS (CASE WHEN has_allergy THEN 'allergic'::public.allergy_group_t ELSE 'non_allergic'::public.allergy_group_t END) STORED,
  status public.subject_status_t NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;
GRANT ALL ON public.subjects TO service_role;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin all on subjects" ON public.subjects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "subject read own" ON public.subjects FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "anyone insert (signup intake)" ON public.subjects FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "subject update own pending" ON public.subjects FOR UPDATE TO authenticated USING (user_id = auth.uid() AND status = 'pending');

CREATE TRIGGER subjects_updated BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto compute bmi_category
CREATE OR REPLACE FUNCTION public.compute_bmi_category()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE b NUMERIC;
BEGIN
  b := NEW.weight_kg / NULLIF((NEW.height_cm/100.0)*(NEW.height_cm/100.0), 0);
  NEW.bmi_category := CASE
    WHEN b < 18.5 THEN 'underweight'::public.bmi_cat_t
    WHEN b < 25 THEN 'normal'::public.bmi_cat_t
    ELSE 'overweight'::public.bmi_cat_t
  END;
  RETURN NEW;
END; $$;
CREATE TRIGGER subjects_bmi_cat BEFORE INSERT OR UPDATE OF weight_kg, height_cm ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.compute_bmi_category();

-- ============ HEALTH/ENV SURVEYS ============
CREATE TABLE public.health_env_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  current_address TEXT,
  hometown_address TEXT,
  residence_duration TEXT,
  pollution_sources JSONB DEFAULT '[]'::jsonb,
  window_frequency TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_env_surveys TO authenticated;
GRANT ALL ON public.health_env_surveys TO service_role;
ALTER TABLE public.health_env_surveys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all env" ON public.health_env_surveys FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "subject read own env" ON public.health_env_surveys FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid()));
CREATE TRIGGER env_updated BEFORE UPDATE ON public.health_env_surveys FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ VITALS (admin captured) ============
CREATE TABLE public.vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  weight_kg NUMERIC(5,2),
  height_cm NUMERIC(5,2),
  bp_systolic INT,
  bp_diastolic INT,
  recorded_by UUID REFERENCES auth.users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vitals TO authenticated;
GRANT ALL ON public.vitals TO service_role;
ALTER TABLE public.vitals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all vitals" ON public.vitals FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "subject read own vitals" ON public.vitals FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid()));

-- ============ LAB SESSIONS ============
CREATE TABLE public.lab_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status public.session_status_t NOT NULL DEFAULT 'scheduled',
  pre_check JSONB DEFAULT '{}'::jsonb,
  section1 JSONB DEFAULT '{}'::jsonb,
  section2 JSONB DEFAULT '{}'::jsonb,
  section3 JSONB DEFAULT '{}'::jsonb,
  section4 JSONB DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lab_sessions TO authenticated;
GRANT ALL ON public.lab_sessions TO service_role;
ALTER TABLE public.lab_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all sessions" ON public.lab_sessions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "subject read own sessions" ON public.lab_sessions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid()));
CREATE TRIGGER sessions_updated BEFORE UPDATE ON public.lab_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ QUOTA CONFIG ============
CREATE TABLE public.quota_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gender public.gender_t NOT NULL,
  bmi_category public.bmi_cat_t NOT NULL,
  allergy_group public.allergy_group_t NOT NULL,
  target_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (gender, bmi_category, allergy_group)
);
GRANT SELECT ON public.quota_config TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quota_config TO authenticated;
GRANT ALL ON public.quota_config TO service_role;
ALTER TABLE public.quota_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "everyone read quota" ON public.quota_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin write quota" ON public.quota_config FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default quotas (total = 36, close to 38; admin can adjust)
INSERT INTO public.quota_config (gender, bmi_category, allergy_group, target_count) VALUES
  ('male','underweight','allergic',3),('male','underweight','non_allergic',3),
  ('male','normal','allergic',3),('male','normal','non_allergic',3),
  ('male','overweight','allergic',3),('male','overweight','non_allergic',3),
  ('female','underweight','allergic',3),('female','underweight','non_allergic',3),
  ('female','normal','allergic',3),('female','normal','non_allergic',3),
  ('female','overweight','allergic',3),('female','overweight','non_allergic',3);

-- ============ QUOTA CHECK FUNCTION ============
CREATE OR REPLACE FUNCTION public.check_quota_available(_gender public.gender_t, _bmi_cat public.bmi_cat_t, _allergy public.allergy_group_t)
RETURNS BOOLEAN LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _target INT; _current INT;
BEGIN
  SELECT target_count INTO _target FROM public.quota_config
    WHERE gender = _gender AND bmi_category = _bmi_cat AND allergy_group = _allergy;
  IF _target IS NULL THEN RETURN false; END IF;
  SELECT COUNT(*) INTO _current FROM public.subjects
    WHERE gender = _gender AND bmi_category = _bmi_cat AND allergy_group = _allergy
      AND status IN ('approved','completed');
  RETURN _current < _target;
END; $$;

-- ============ QUOTA SUMMARY VIEW ============
CREATE OR REPLACE VIEW public.quota_summary AS
SELECT q.gender, q.bmi_category, q.allergy_group, q.target_count,
  COALESCE((SELECT COUNT(*) FROM public.subjects s
    WHERE s.gender=q.gender AND s.bmi_category=q.bmi_category AND s.allergy_group=q.allergy_group
      AND s.status IN ('approved','completed')), 0) AS current_count
FROM public.quota_config q;
GRANT SELECT ON public.quota_summary TO authenticated;
