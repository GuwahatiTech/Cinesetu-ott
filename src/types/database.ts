import type { AccessType, GenreName, LanguageCode, MovieArtworkTheme } from './index';

export type AppRole = 'user' | 'editor' | 'admin';
export type AgeRating = 'U' | 'U/A 13+' | 'U/A 16+' | 'A';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          preferred_language: LanguageCode;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          avatar_url?: string | null;
          preferred_language?: LanguageCode;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          preferred_language?: LanguageCode;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: AppRole;
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: AppRole;
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          role?: AppRole;
          granted_by?: string | null;
        };
        Relationships: [];
      };
      genres: {
        Row: {
          id: GenreName;
          label: string;
          slug: string;
          description: string;
          accent_color: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: GenreName;
          label: string;
          slug: string;
          description?: string;
          accent_color?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          label?: string;
          slug?: string;
          description?: string;
          accent_color?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      movies: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          language: LanguageCode;
          language_label: string;
          sub_categories: string[];
          release_year: number;
          duration_minutes: number;
          rating: number;
          age_rating: AgeRating;
          poster_url: string;
          backdrop_url: string;
          artwork_theme: MovieArtworkTheme | Json;
          access_type: AccessType;
          is_featured: boolean;
          is_trending: boolean;
          is_latest: boolean;
          is_popular_in_assam: boolean;
          is_classic: boolean;
          is_award_winning: boolean;
          is_demo_content: boolean;
          is_published: boolean;
          cast_members: string[];
          director: string;
          subtitles: string[];
          audio_tracks: string[];
          video_url: string | null;
          trailer_url: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          slug: string;
          title: string;
          description: string;
          language: LanguageCode;
          language_label: string;
          sub_categories?: string[];
          release_year: number;
          duration_minutes: number;
          rating?: number;
          age_rating?: AgeRating;
          poster_url?: string;
          backdrop_url?: string;
          artwork_theme?: MovieArtworkTheme | Json;
          access_type?: AccessType;
          is_featured?: boolean;
          is_trending?: boolean;
          is_latest?: boolean;
          is_popular_in_assam?: boolean;
          is_classic?: boolean;
          is_award_winning?: boolean;
          is_demo_content?: boolean;
          is_published?: boolean;
          cast_members?: string[];
          director?: string;
          subtitles?: string[];
          audio_tracks?: string[];
          video_url?: string | null;
          trailer_url?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string;
          language?: LanguageCode;
          language_label?: string;
          sub_categories?: string[];
          release_year?: number;
          duration_minutes?: number;
          rating?: number;
          age_rating?: AgeRating;
          poster_url?: string;
          backdrop_url?: string;
          artwork_theme?: MovieArtworkTheme | Json;
          access_type?: AccessType;
          is_featured?: boolean;
          is_trending?: boolean;
          is_latest?: boolean;
          is_popular_in_assam?: boolean;
          is_classic?: boolean;
          is_award_winning?: boolean;
          is_demo_content?: boolean;
          is_published?: boolean;
          cast_members?: string[];
          director?: string;
          subtitles?: string[];
          audio_tracks?: string[];
          video_url?: string | null;
          trailer_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      movie_genres: {
        Row: {
          movie_id: string;
          genre_id: GenreName;
        };
        Insert: {
          movie_id: string;
          genre_id: GenreName;
        };
        Update: {
          movie_id?: string;
          genre_id?: GenreName;
        };
        Relationships: [
          {
            foreignKeyName: 'movie_genres_movie_id_fkey';
            columns: ['movie_id'];
            isOneToOne: false;
            referencedRelation: 'movies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'movie_genres_genre_id_fkey';
            columns: ['genre_id'];
            isOneToOne: false;
            referencedRelation: 'genres';
            referencedColumns: ['id'];
          },
        ];
      };
      watchlists: {
        Row: {
          id: string;
          user_id: string;
          movie_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          movie_id: string;
          created_at?: string;
        };
        Update: {
          movie_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'watchlists_movie_id_fkey';
            columns: ['movie_id'];
            isOneToOne: false;
            referencedRelation: 'movies';
            referencedColumns: ['id'];
          },
        ];
      };
      watch_history: {
        Row: {
          id: string;
          user_id: string;
          movie_id: string;
          progress_seconds: number;
          duration_seconds: number;
          completed: boolean;
          last_watched_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          movie_id: string;
          progress_seconds?: number;
          duration_seconds?: number;
          completed?: boolean;
          last_watched_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          progress_seconds?: number;
          duration_seconds?: number;
          completed?: boolean;
          last_watched_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'watch_history_movie_id_fkey';
            columns: ['movie_id'];
            isOneToOne: false;
            referencedRelation: 'movies';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_editor_or_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: AppRole;
      language_code: LanguageCode;
      access_type: AccessType;
      age_rating: AgeRating;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type UserRoleRow = Database['public']['Tables']['user_roles']['Row'];
export type GenreRow = Database['public']['Tables']['genres']['Row'];
export type MovieRow = Database['public']['Tables']['movies']['Row'];
export type MovieInsert = Database['public']['Tables']['movies']['Insert'];
export type MovieUpdate = Database['public']['Tables']['movies']['Update'];
export type WatchlistRow = Database['public']['Tables']['watchlists']['Row'];
export type WatchHistoryRow = Database['public']['Tables']['watch_history']['Row'];
