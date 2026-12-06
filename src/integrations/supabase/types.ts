export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_deletion_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      annual_themes: {
        Row: {
          created_at: string
          discussion_questions: string
          exercises: string
          id: string
          month: number
          objectives: string
          practical_actions: string
          presentation: string
          review_summary: string
          title: string
          updated_at: string
          updated_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discussion_questions?: string
          exercises?: string
          id?: string
          month: number
          objectives?: string
          practical_actions?: string
          presentation?: string
          review_summary?: string
          title: string
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Update: {
          created_at?: string
          discussion_questions?: string
          exercises?: string
          id?: string
          month?: number
          objectives?: string
          practical_actions?: string
          presentation?: string
          review_summary?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      cities: {
        Row: {
          id: string
          name: string
          region_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          region_id: string
        }
        Update: {
          id?: string
          name?: string
          region_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cities_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      coordinator_bootstrap: {
        Row: {
          consumed_at: string | null
          email: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          email: string
          id?: boolean
        }
        Update: {
          consumed_at?: string | null
          email?: string
          id?: boolean
        }
        Relationships: []
      }
      countries: {
        Row: {
          code: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      foyer_creation_requests: {
        Row: {
          city_id: string
          country_id: string
          created_at: string
          decision_reason: string | null
          description: string
          foyer_id: string | null
          id: string
          locality_id: string
          meeting_day: string
          meeting_place: string
          name: string
          region_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          country_id: string
          created_at?: string
          decision_reason?: string | null
          description?: string
          foyer_id?: string | null
          id?: string
          locality_id: string
          meeting_day?: string
          meeting_place?: string
          name: string
          region_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city_id?: string
          country_id?: string
          created_at?: string
          decision_reason?: string | null
          description?: string
          foyer_id?: string | null
          id?: string
          locality_id?: string
          meeting_day?: string
          meeting_place?: string
          name?: string
          region_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "foyer_creation_requests_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_creation_requests_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_creation_requests_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_creation_requests_locality_id_fkey"
            columns: ["locality_id"]
            isOneToOne: false
            referencedRelation: "localities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_creation_requests_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_creation_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      foyer_members: {
        Row: {
          foyer_id: string
          id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          foyer_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          foyer_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "foyer_members_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyer_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      foyers: {
        Row: {
          city_id: string
          country_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          is_demo: boolean
          latitude: number | null
          locality_id: string
          longitude: number | null
          meeting_day: string
          meeting_place: string
          name: string
          region_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          country_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          latitude?: number | null
          locality_id: string
          longitude?: number | null
          meeting_day?: string
          meeting_place?: string
          name: string
          region_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          city_id?: string
          country_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          latitude?: number | null
          locality_id?: string
          longitude?: number | null
          meeting_day?: string
          meeting_place?: string
          name?: string
          region_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "foyers_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyers_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyers_locality_id_fkey"
            columns: ["locality_id"]
            isOneToOne: false
            referencedRelation: "localities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foyers_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      localities: {
        Row: {
          city_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          id?: string
          name: string
        }
        Update: {
          city_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "localities_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_attendance: {
        Row: {
          attendee_type: string
          guest_name: string
          id: string
          meeting_id: string
          recorded_at: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_type?: string
          guest_name?: string
          id?: string
          meeting_id: string
          recorded_at?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          attendee_type?: string
          guest_name?: string
          id?: string
          meeting_id?: string
          recorded_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_attendance_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_reports: {
        Row: {
          action_items: string
          author_id: string | null
          commitments_followup: string
          created_at: string
          decisions: string
          foyer_id: string
          guests_count: number
          id: string
          meeting_id: string
          present_members_count: number
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_items?: string
          author_id?: string | null
          commitments_followup?: string
          created_at?: string
          decisions?: string
          foyer_id: string
          guests_count?: number
          id?: string
          meeting_id: string
          present_members_count?: number
          summary?: string
          updated_at?: string
        }
        Update: {
          action_items?: string
          author_id?: string | null
          commitments_followup?: string
          created_at?: string
          decisions?: string
          foyer_id?: string
          guests_count?: number
          id?: string
          meeting_id?: string
          present_members_count?: number
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_reports_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_reports_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: true
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          created_at: string
          created_by: string | null
          facilitator_name: string
          foyer_id: string
          guests_count: number
          id: string
          location: string
          meeting_date: string
          status: string
          step_commitments: string
          step_solidarity: string
          step_theme: string
          step_welcome: string
          theme_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          facilitator_name?: string
          foyer_id: string
          guests_count?: number
          id?: string
          location?: string
          meeting_date: string
          status?: string
          step_commitments?: string
          step_solidarity?: string
          step_theme?: string
          step_welcome?: string
          theme_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          facilitator_name?: string
          foyer_id?: string
          guests_count?: number
          id?: string
          location?: string
          meeting_date?: string
          status?: string
          step_commitments?: string
          step_solidarity?: string
          step_theme?: string
          step_welcome?: string
          theme_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "annual_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      member_skills: {
        Row: {
          availability: string
          category: string
          city: string
          country: string
          created_at: string
          description: string
          display_name: string
          foyer_id: string | null
          headline: string
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          category: string
          city?: string
          country?: string
          created_at?: string
          description?: string
          display_name: string
          foyer_id?: string | null
          headline: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          availability?: string
          category?: string
          city?: string
          country?: string
          created_at?: string
          description?: string
          display_name?: string
          foyer_id?: string | null
          headline?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_skills_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_requests: {
        Row: {
          created_at: string
          decision_reason: string | null
          foyer_id: string
          id: string
          message: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_reason?: string | null
          foyer_id: string
          id?: string
          message?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decision_reason?: string | null
          foyer_id?: string
          id?: string
          message?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_requests_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          application_instructions: string
          author_id: string
          author_name: string
          category: string
          city: string
          country: string
          created_at: string
          deadline: string | null
          description: string
          foyer_id: string | null
          id: string
          moderated_at: string | null
          moderated_by: string | null
          moderation_note: string
          moderation_status: string
          opportunity_type: string
          organization: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_instructions?: string
          author_id: string
          author_name?: string
          category: string
          city?: string
          country?: string
          created_at?: string
          deadline?: string | null
          description: string
          foyer_id?: string | null
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string
          moderation_status?: string
          opportunity_type: string
          organization?: string
          title: string
          updated_at?: string
        }
        Update: {
          application_instructions?: string
          author_id?: string
          author_name?: string
          category?: string
          city?: string
          country?: string
          created_at?: string
          deadline?: string | null
          description?: string
          foyer_id?: string | null
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_note?: string
          moderation_status?: string
          opportunity_type?: string
          organization?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_reports: {
        Row: {
          created_at: string
          id: string
          opportunity_id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          opportunity_id: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          opportunity_id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_reports_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      organizational_assignments: {
        Row: {
          country_id: string | null
          foyer_id: string | null
          id: string
          region_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_id?: string | null
          foyer_id?: string | null
          id?: string
          region_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          country_id?: string | null
          foyer_id?: string | null
          id?: string
          region_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizational_assignments_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizational_assignments_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizational_assignments_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizational_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string
          country: string
          created_at: string
          first_name: string
          id: string
          last_name: string
          locality: string
          phone: string
          preferences: NonNullable<Json>
          profession: string
          region: string
          skills: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          city?: string
          country?: string
          created_at?: string
          first_name?: string
          id: string
          last_name?: string
          locality?: string
          phone?: string
          preferences?: NonNullable<Json>
          profession?: string
          region?: string
          skills?: string
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          city?: string
          country?: string
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          locality?: string
          phone?: string
          preferences?: NonNullable<Json>
          profession?: string
          region?: string
          skills?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_documents: {
        Row: {
          created_at: string
          doc_type: string
          id: string
          notes: string
          project_id: string
          title: string
          uploaded_by: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type?: string
          id?: string
          notes?: string
          project_id: string
          title: string
          uploaded_by: string
          url?: string
        }
        Update: {
          created_at?: string
          doc_type?: string
          id?: string
          notes?: string
          project_id?: string
          title?: string
          uploaded_by?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_updates: {
        Row: {
          author_id: string
          author_name: string
          content: string
          created_at: string
          id: string
          indicator_progress: string
          project_id: string
          status_snapshot: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          content: string
          created_at?: string
          id?: string
          indicator_progress?: string
          project_id: string
          status_snapshot?: string | null
          title: string
        }
        Update: {
          author_id?: string
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          indicator_progress?: string
          project_id?: string
          status_snapshot?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          activities: string
          beneficiaries: string
          created_at: string
          expected_results: string
          final_report: string
          foyer_id: string
          id: string
          indicators: string
          leader_name: string
          name: string
          needed_skills: string
          objectives: string
          owner_id: string
          partners: string
          presentation: string
          problem_statement: string
          proposed_solution: string
          required_resources: string
          status: string
          timeline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activities?: string
          beneficiaries?: string
          created_at?: string
          expected_results?: string
          final_report?: string
          foyer_id: string
          id?: string
          indicators?: string
          leader_name?: string
          name: string
          needed_skills?: string
          objectives?: string
          owner_id: string
          partners?: string
          presentation: string
          problem_statement?: string
          proposed_solution?: string
          required_resources?: string
          status?: string
          timeline?: string
          updated_at?: string
        }
        Update: {
          activities?: string
          beneficiaries?: string
          created_at?: string
          expected_results?: string
          final_report?: string
          foyer_id?: string
          id?: string
          indicators?: string
          leader_name?: string
          name?: string
          needed_skills?: string
          objectives?: string
          owner_id?: string
          partners?: string
          presentation?: string
          problem_statement?: string
          proposed_solution?: string
          required_resources?: string
          status?: string
          timeline?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          country_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          country_id: string
          id?: string
          name: string
        }
        Update: {
          country_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "regions_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      solidarity_followups: {
        Row: {
          author_id: string
          author_name: string
          created_at: string
          id: string
          is_confidential: boolean
          note: string
          request_id: string
          status_after: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          created_at?: string
          id?: string
          is_confidential?: boolean
          note: string
          request_id: string
          status_after?: string | null
        }
        Update: {
          author_id?: string
          author_name?: string
          created_at?: string
          id?: string
          is_confidential?: boolean
          note?: string
          request_id?: string
          status_after?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solidarity_followups_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "solidarity_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      solidarity_offers: {
        Row: {
          city: string
          country: string
          created_at: string
          description: string
          foyer_id: string | null
          id: string
          offer_type: string
          provider_id: string
          provider_name: string
          request_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          country?: string
          created_at?: string
          description: string
          foyer_id?: string | null
          id?: string
          offer_type: string
          provider_id: string
          provider_name?: string
          request_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          city?: string
          country?: string
          created_at?: string
          description?: string
          foyer_id?: string | null
          id?: string
          offer_type?: string
          provider_id?: string
          provider_name?: string
          request_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solidarity_offers_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solidarity_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "solidarity_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      solidarity_requests: {
        Row: {
          allow_public_identity: boolean
          beneficiary_label: string
          category: string
          city: string
          coordinator_id: string | null
          coordinator_name: string
          country: string
          created_at: string
          description: string
          foyer_id: string | null
          id: string
          requester_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_public_identity?: boolean
          beneficiary_label?: string
          category: string
          city?: string
          coordinator_id?: string | null
          coordinator_name?: string
          country?: string
          created_at?: string
          description: string
          foyer_id?: string | null
          id?: string
          requester_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          allow_public_identity?: boolean
          beneficiary_label?: string
          category?: string
          city?: string
          coordinator_id?: string | null
          coordinator_name?: string
          country?: string
          created_at?: string
          description?: string
          foyer_id?: string | null
          id?: string
          requester_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solidarity_requests_foyer_id_fkey"
            columns: ["foyer_id"]
            isOneToOne: false
            referencedRelation: "foyers"
            referencedColumns: ["id"]
          },
        ]
      }
      theme_resources: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          resource_type: string
          summary: string
          theme_id: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          resource_type?: string
          summary?: string
          theme_id: string
          title: string
          url?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          resource_type?: string
          summary?: string
          theme_id?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "theme_resources_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "annual_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_responsibility: {
        Args: {
          _country_id?: string
          _foyer_id?: string
          _region_id?: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      can_manage_foyer: { Args: { _foyer_id: string }; Returns: boolean }
      can_manage_meeting: { Args: { _meeting_id: string }; Returns: boolean }
      can_manage_project: { Args: { _project_id: string }; Returns: boolean }
      can_manage_solidarity_request: {
        Args: { _request_id: string }
        Returns: boolean
      }
      can_review_creation: {
        Args: { _country: string; _region: string }
        Returns: boolean
      }
      community_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      foyer_member_roster: {
        Args: { _foyer_id: string }
        Returns: {
          first_name: string
          last_name: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_any_coordinator: { Args: { _user_id: string }; Returns: boolean }
      is_foyer_member: { Args: { _foyer_id: string }; Returns: boolean }
      public_foyer_summaries: {
        Args: Record<PropertyKey, never>
        Returns: {
          foyer_id: string
          member_count: number
          next_meeting_date: string
          next_meeting_title: string
        }[]
      }
      review_foyer_creation: {
        Args: { _approve: boolean; _id: string; _reason?: string }
        Returns: string
      }
      review_membership: {
        Args: { _approve: boolean; _id: string; _reason?: string }
        Returns: undefined
      }
      revoke_responsibility: { Args: { _id: string }; Returns: undefined }
      scoped_stats: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "international" | "national" | "regional" | "local" | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["international", "national", "regional", "local", "member"],
    },
  },
} as const
