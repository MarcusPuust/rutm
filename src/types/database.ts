/**
 * Esimese migratsiooni andmebaasileping (snake_case).
 * Rakenduse olemasolev camelCase Profile-tüüp jääb muutmata.
 * Pärast migratsiooni rakendamist saab tüübid Supabase CLI abil uuesti genereerida.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          /** Privaatse avatari objektitee, mitte aeguv allkirjastatud URL. */
          avatar_url: string | null;
          weekly_goal_days: number;
          min_minutes: number;
          onboarding_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        /** Rea loob auth.users trigger; kliendil puudub INSERT-õigus. */
        Insert: {
          id: string;
          name: string;
          avatar_url?: string | null;
          weekly_goal_days?: number;
          min_minutes?: number;
          onboarding_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        /** Ainult kliendile lubatud muudetavad veerud. */
        Update: {
          name?: string;
          avatar_url?: string | null;
          weekly_goal_days?: number;
          min_minutes?: number;
          onboarding_completed_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
