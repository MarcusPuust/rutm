/**
 * Migratsioonide andmebaasileping (snake_case).
 * Rakenduse olemasolev camelCase Profile-tüüp jääb muutmata.
 * Pärast migratsiooni rakendamist saab tüübid Supabase CLI abil uuesti genereerida.
 */
import type { ActivityType, RoutePoint, Split } from './index';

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
      /** Klient ainult loeb; muudatused käivad create_team ja join_team kaudu. */
      teams: {
        Row: {
          id: string;
          name: string;
          invite_code: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      team_members: {
        Row: {
          team_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      /** Hoog. activity_id on tekst, kuni tabelit activities pole. */
      reactions: {
        Row: {
          activity_id: string;
          /** Trenni autor – temale läheb teavitus */
          owner_id: string;
          user_id: string;
          created_at: string;
        };
        /** user_id ja created_at paneb andmebaas ise. */
        Insert: {
          activity_id: string;
          owner_id: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'reactions_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      /** Müks. Sama inimest saab müksata kord päevas (viga 23505). */
      nudges: {
        Row: {
          id: string;
          from_user: string;
          to_user: string;
          created_at: string;
        };
        /** from_user, id ja created_at paneb andmebaas ise. */
        Insert: {
          to_user: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'nudges_from_user_fkey';
            columns: ['from_user'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'nudges_to_user_fkey';
            columns: ['to_user'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      activities: {
        Row: {
          id: string;
          user_id: string;
          type: ActivityType;
          started_at: string;
          duration_seconds: number;
          distance_meters: number;
          route: RoutePoint[];
          splits: Split[];
          shared_to_team: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          type: ActivityType;
          started_at: string;
          duration_seconds: number;
          distance_meters: number;
          route?: RoutePoint[];
          splits?: Split[];
          shared_to_team?: boolean;
          created_at?: string;
        };
        Update: {
          shared_to_team?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'activities_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    
    Views: { [_ in never]: never };
    Functions: {
      create_team: {
        Args: { team_name: string };
        Returns: Database['public']['Tables']['teams']['Row'];
      };
      /** Vead: team_not_found, team_full */
      join_team: {
        Args: { code: string };
        Returns: Database['public']['Tables']['teams']['Row'];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
export type TeamRow = Database['public']['Tables']['teams']['Row'];
export type ReactionRow = Database['public']['Tables']['reactions']['Row'];
export type NudgeRow = Database['public']['Tables']['nudges']['Row'];
export type ActivityRow = Database['public']['Tables']['activities']['Row'];
export type ActivityInsert = Database['public']['Tables']['activities']['Insert'];