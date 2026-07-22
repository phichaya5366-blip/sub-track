export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      health_env_surveys: {
        Row: {
          created_at: string;
          current_address: string | null;
          hometown_address: string | null;
          id: string;
          notes: string | null;
          pollution_sources: Json | null;
          residence_duration: string | null;
          subject_id: string;
          updated_at: string;
          window_frequency: string | null;
        };
        Insert: {
          created_at?: string;
          current_address?: string | null;
          hometown_address?: string | null;
          id?: string;
          notes?: string | null;
          pollution_sources?: Json | null;
          residence_duration?: string | null;
          subject_id: string;
          updated_at?: string;
          window_frequency?: string | null;
        };
        Update: {
          created_at?: string;
          current_address?: string | null;
          hometown_address?: string | null;
          id?: string;
          notes?: string | null;
          pollution_sources?: Json | null;
          residence_duration?: string | null;
          subject_id?: string;
          updated_at?: string;
          window_frequency?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "health_env_surveys_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      lab_sessions: {
        Row: {
          created_at: string;
          id: string;
          notes: string | null;
          pre_check: Json | null;
          scheduled_at: string;
          section1: Json | null;
          section2: Json | null;
          section3: Json | null;
          section4: Json | null;
          post_eval: Json | null;
          status: Database["public"]["Enums"]["session_status_t"];
          subject_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          pre_check?: Json | null;
          scheduled_at: string;
          section1?: Json | null;
          section2?: Json | null;
          section3?: Json | null;
          section4?: Json | null;
          post_eval?: Json | null;
          status?: Database["public"]["Enums"]["session_status_t"];
          subject_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          pre_check?: Json | null;
          scheduled_at?: string;
          section1?: Json | null;
          section2?: Json | null;
          section3?: Json | null;
          section4?: Json | null;
          post_eval?: Json | null;
          status?: Database["public"]["Enums"]["session_status_t"];
          subject_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lab_sessions_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      quota_config: {
        Row: {
          allergy_group: Database["public"]["Enums"]["allergy_group_t"];
          bmi_category: Database["public"]["Enums"]["bmi_cat_t"];
          gender: Database["public"]["Enums"]["gender_t"];
          id: string;
          target_count: number;
          updated_at: string;
        };
        Insert: {
          allergy_group: Database["public"]["Enums"]["allergy_group_t"];
          bmi_category: Database["public"]["Enums"]["bmi_cat_t"];
          gender: Database["public"]["Enums"]["gender_t"];
          id?: string;
          target_count?: number;
          updated_at?: string;
        };
        Update: {
          allergy_group?: Database["public"]["Enums"]["allergy_group_t"];
          bmi_category?: Database["public"]["Enums"]["bmi_cat_t"];
          gender?: Database["public"]["Enums"]["gender_t"];
          id?: string;
          target_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          age: number;
          allergy_diagnosed: string | null;
          allergy_group: Database["public"]["Enums"]["allergy_group_t"] | null;
          allergy_symptoms: Json | null;
          antihistamine_use: string | null;
          available_times: Json | null;
          bmi: number | null;
          bmi_category: Database["public"]["Enums"]["bmi_cat_t"] | null;
          contact_channel: string | null;
          created_at: string;
          first_name: string;
          gender: Database["public"]["Enums"]["gender_t"];
          has_allergy: boolean;
          height_cm: number;
          id: string;
          last_name: string;
          life_impact: string | null;
          nickname: string | null;
          notes: string | null;
          phone: string | null;
          respiratory_disease: string | null;
          smoking: string | null;
          status: Database["public"]["Enums"]["subject_status_t"];
          subject_code: string | null;
          subject_type: string | null;
          symptom_frequency: string | null;
          updated_at: string;
          user_id: string | null;
          weight_kg: number;
          bank_name: string | null;
          bank_account_number: string | null;
          bank_account_name: string | null;
          promptpay_number: string | null;
          current_address: string | null;
          hometown_address: string | null;
          residence_duration: string | null;
          window_frequency: string | null;
          title: string | null;
          birth_date: string | null;
        };
        Insert: {
          age: number;
          allergy_diagnosed?: string | null;
          allergy_group?: Database["public"]["Enums"]["allergy_group_t"] | null;
          allergy_symptoms?: Json | null;
          antihistamine_use?: string | null;
          available_times?: Json | null;
          bmi?: number | null;
          bmi_category?: Database["public"]["Enums"]["bmi_cat_t"] | null;
          contact_channel?: string | null;
          created_at?: string;
          first_name: string;
          gender: Database["public"]["Enums"]["gender_t"];
          has_allergy?: boolean;
          height_cm: number;
          id?: string;
          last_name: string;
          life_impact?: string | null;
          nickname?: string | null;
          notes?: string | null;
          phone?: string | null;
          respiratory_disease?: string | null;
          smoking?: string | null;
          status?: Database["public"]["Enums"]["subject_status_t"];
          subject_code?: string | null;
          subject_type?: string | null;
          symptom_frequency?: string | null;
          updated_at?: string;
          user_id?: string | null;
          weight_kg: number;
          bank_name?: string | null;
          bank_account_number?: string | null;
          bank_account_name?: string | null;
          promptpay_number?: string | null;
          current_address?: string | null;
          hometown_address?: string | null;
          residence_duration?: string | null;
          window_frequency?: string | null;
          title?: string | null;
          birth_date?: string | null;
        };
        Update: {
          age?: number;
          allergy_diagnosed?: string | null;
          allergy_group?: Database["public"]["Enums"]["allergy_group_t"] | null;
          allergy_symptoms?: Json | null;
          antihistamine_use?: string | null;
          available_times?: Json | null;
          bmi?: number | null;
          bmi_category?: Database["public"]["Enums"]["bmi_cat_t"] | null;
          contact_channel?: string | null;
          created_at?: string;
          first_name?: string;
          gender?: Database["public"]["Enums"]["gender_t"];
          has_allergy?: boolean;
          height_cm?: number;
          id?: string;
          last_name?: string;
          life_impact?: string | null;
          nickname?: string | null;
          notes?: string | null;
          phone?: string | null;
          respiratory_disease?: string | null;
          smoking?: string | null;
          status?: Database["public"]["Enums"]["subject_status_t"];
          subject_code?: string | null;
          subject_type?: string | null;
          symptom_frequency?: string | null;
          updated_at?: string;
          user_id?: string | null;
          weight_kg?: number;
          bank_name?: string | null;
          bank_account_number?: string | null;
          bank_account_name?: string | null;
          promptpay_number?: string | null;
          current_address?: string | null;
          hometown_address?: string | null;
          residence_duration?: string | null;
          window_frequency?: string | null;
          title?: string | null;
          birth_date?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      vitals: {
        Row: {
          bp_diastolic: number | null;
          bp_systolic: number | null;
          heart_rate: number | null;
          height_cm: number | null;
          id: string;
          recorded_at: string;
          recorded_by: string | null;
          session_id: string | null;
          subject_id: string;
          visit_number: number | null;
          weight_kg: number | null;
          body_age: number | null;
          body_fat_pct: number | null;
          body_fat_kg: number | null;
          muscle_pct: number | null;
          muscle_kg: number | null;
          fat_free_mass_kg: number | null;
          bone_mass_kg: number | null;
          bmr: number | null;
          body_water_pct: number | null;
          protein: number | null;
          skeletal_muscle_kg: number | null;
          visceral_fat_index: number | null;
          body_comp_notes: string | null;
        };
        Insert: {
          bp_diastolic?: number | null;
          bp_systolic?: number | null;
          heart_rate?: number | null;
          height_cm?: number | null;
          id?: string;
          recorded_at?: string;
          recorded_by?: string | null;
          session_id?: string | null;
          subject_id: string;
          visit_number?: number | null;
          weight_kg?: number | null;
          body_age?: number | null;
          body_fat_pct?: number | null;
          body_fat_kg?: number | null;
          muscle_pct?: number | null;
          muscle_kg?: number | null;
          fat_free_mass_kg?: number | null;
          bone_mass_kg?: number | null;
          bmr?: number | null;
          body_water_pct?: number | null;
          protein?: number | null;
          skeletal_muscle_kg?: number | null;
          visceral_fat_index?: number | null;
          body_comp_notes?: string | null;
        };
        Update: {
          bp_diastolic?: number | null;
          bp_systolic?: number | null;
          heart_rate?: number | null;
          height_cm?: number | null;
          id?: string;
          recorded_at?: string;
          recorded_by?: string | null;
          session_id?: string | null;
          subject_id?: string;
          visit_number?: number | null;
          weight_kg?: number | null;
          body_age?: number | null;
          body_fat_pct?: number | null;
          body_fat_kg?: number | null;
          muscle_pct?: number | null;
          muscle_kg?: number | null;
          fat_free_mass_kg?: number | null;
          bone_mass_kg?: number | null;
          bmr?: number | null;
          body_water_pct?: number | null;
          protein?: number | null;
          skeletal_muscle_kg?: number | null;
          visceral_fat_index?: number | null;
          body_comp_notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "vitals_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      quota_summary: {
        Row: {
          allergy_group: Database["public"]["Enums"]["allergy_group_t"] | null;
          bmi_category: Database["public"]["Enums"]["bmi_cat_t"] | null;
          current_count: number | null;
          gender: Database["public"]["Enums"]["gender_t"] | null;
          target_count: number | null;
        };
        Insert: {
          allergy_group?: Database["public"]["Enums"]["allergy_group_t"] | null;
          bmi_category?: Database["public"]["Enums"]["bmi_cat_t"] | null;
          current_count?: never;
          gender?: Database["public"]["Enums"]["gender_t"] | null;
          target_count?: number | null;
        };
        Update: {
          allergy_group?: Database["public"]["Enums"]["allergy_group_t"] | null;
          bmi_category?: Database["public"]["Enums"]["bmi_cat_t"] | null;
          current_count?: never;
          gender?: Database["public"]["Enums"]["gender_t"] | null;
          target_count?: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      check_quota_available: {
        Args: {
          _allergy: Database["public"]["Enums"]["allergy_group_t"];
          _bmi_cat: Database["public"]["Enums"]["bmi_cat_t"];
          _gender: Database["public"]["Enums"]["gender_t"];
        };
        Returns: boolean;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      allergy_group_t: "allergic" | "non_allergic";
      app_role: "admin" | "subject";
      bmi_cat_t: "underweight" | "normal" | "overweight";
      gender_t: "male" | "female" | "other";
      session_status_t: "scheduled" | "in_progress" | "completed" | "cancelled";
      subject_status_t: "pending" | "approved" | "rejected" | "completed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      allergy_group_t: ["allergic", "non_allergic"],
      app_role: ["admin", "subject"],
      bmi_cat_t: ["underweight", "normal", "overweight"],
      gender_t: ["male", "female", "other"],
      session_status_t: ["scheduled", "in_progress", "completed", "cancelled"],
      subject_status_t: ["pending", "approved", "rejected", "completed"],
    },
  },
} as const;
