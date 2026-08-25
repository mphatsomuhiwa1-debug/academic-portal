export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          name: string
          target_grade: number
          reminder_minutes: number
          daily_target_topics: number
          critical_threshold: number
          mid_semester_target: number
          review_intervals: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name?: string
          target_grade?: number
          reminder_minutes?: number
          daily_target_topics?: number
          critical_threshold?: number
          mid_semester_target?: number
          review_intervals?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          target_grade?: number
          reminder_minutes?: number
          daily_target_topics?: number
          critical_threshold?: number
          mid_semester_target?: number
          review_intervals?: Json
          created_at?: string
          updated_at?: string
        }
      }
      // ... other tables
    }
  }
}