-- Update handle_new_user trigger to dynamically read options.data.role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _role_str TEXT;
  _role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email);
  
  _role_str := NEW.raw_user_meta_data->>'role';
  IF _role_str = 'admin' THEN
    _role := 'admin'::public.app_role;
  ELSE
    _role := 'subject'::public.app_role;
  END IF;
  
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role);
  RETURN NEW;
END; $$;
