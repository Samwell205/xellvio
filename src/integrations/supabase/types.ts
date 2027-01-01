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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academy_courses: {
        Row: {
          category: string
          cover_url: string | null
          created_at: string
          description: string
          duration_minutes: number
          id: string
          is_premium: boolean
          is_published: boolean
          level: string
          order_index: number
          slug: string
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          duration_minutes?: number
          id?: string
          is_premium?: boolean
          is_published?: boolean
          level?: string
          order_index?: number
          slug: string
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          duration_minutes?: number
          id?: string
          is_premium?: boolean
          is_published?: boolean
          level?: string
          order_index?: number
          slug?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      academy_enrollments: {
        Row: {
          certificate_code: string | null
          completed_at: string | null
          course_id: string
          created_at: string
          enrolled_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_code?: string | null
          completed_at?: string | null
          course_id: string
          created_at?: string
          enrolled_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          certificate_code?: string | null
          completed_at?: string | null
          course_id?: string
          created_at?: string
          enrolled_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "academy_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_lesson_progress: {
        Row: {
          completed_at: string
          enrollment_id: string
          id: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          enrollment_id: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          enrollment_id?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_lesson_progress_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "academy_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "academy_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_lessons: {
        Row: {
          content: string
          course_id: string
          created_at: string
          duration_minutes: number
          id: string
          is_free_preview: boolean
          order_index: number
          prerequisite_lesson_id: string | null
          slug: string
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string
          course_id: string
          created_at?: string
          duration_minutes?: number
          id?: string
          is_free_preview?: boolean
          order_index?: number
          prerequisite_lesson_id?: string | null
          slug: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          content?: string
          course_id?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          is_free_preview?: boolean
          order_index?: number
          prerequisite_lesson_id?: string | null
          slug?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academy_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "academy_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_lessons_prerequisite_lesson_id_fkey"
            columns: ["prerequisite_lesson_id"]
            isOneToOne: false
            referencedRelation: "academy_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      account_assistant_threads: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      account_members: {
        Row: {
          accepted_at: string | null
          account_id: string
          created_at: string
          id: string
          invited_by: string | null
          invited_email: string
          permissions: NonNullable<Json>
          role: Database["public"]["Enums"]["account_member_role"]
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          account_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          invited_email: string
          permissions?: NonNullable<Json>
          role?: Database["public"]["Enums"]["account_member_role"]
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          account_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          invited_email?: string
          permissions?: NonNullable<Json>
          role?: Database["public"]["Enums"]["account_member_role"]
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_members_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_signup_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      accounts: {
        Row: {
          auto_recharge_amount: number
          auto_recharge_enabled: boolean
          auto_recharge_threshold: number
          auto_screen_uploads: boolean
          avatar_url: string | null
          business_address: string | null
          business_reg_number: string | null
          click_domain: string | null
          company: string | null
          contact_email: string | null
          created_at: string
          credit_balance: number
          email: string | null
          full_name: string | null
          gorgias_api_key_enc: string | null
          gorgias_domain: string | null
          gorgias_email: string | null
          gorgias_enabled: boolean
          growth_goal: string | null
          id: string
          industry: string | null
          is_seller: boolean
          last_seen_at: string | null
          last_seen_city: string | null
          last_seen_country: string | null
          last_seen_ip: string | null
          last_seen_region: string | null
          legal_business_name: string | null
          monthly_volume_estimate: number | null
          onboarding_status: string
          opt_in_description: string | null
          opt_in_screenshot_url: string | null
          phone: string | null
          policies_accepted: Json | null
          policies_accepted_version: string | null
          privacy_policy_url: string | null
          sample_message: string | null
          seller_balance: number
          seller_lifetime_earnings: number
          sending_suspended_at: string | null
          sending_suspended_reason: string | null
          signup_campaign: string | null
          signup_city: string | null
          signup_country: string | null
          signup_ip: string | null
          signup_medium: string | null
          signup_region: string | null
          signup_session_id: string | null
          signup_source: string | null
          smart_sending_enabled: boolean
          smart_sending_hours: number
          sms_consent_disclosures_confirmed_at: string | null
          sms_consent_disclosures_version: string | null
          sms_target_countries: string[] | null
          suspended_at: string | null
          team_size: string | null
          telnyx_messaging_profile_created_at: string | null
          telnyx_messaging_profile_id: string | null
          telnyx_number_id: string | null
          telnyx_phone_number: string | null
          terms_accepted_at: string | null
          terms_url: string | null
          tollfree_setup_fee_due_cents: number
          tollfree_setup_fee_paid_at: string | null
          tos_current_version_accepted: string | null
          updated_at: string
          use_case_description: string | null
          warnings_counted_from: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          auto_recharge_amount?: number
          auto_recharge_enabled?: boolean
          auto_recharge_threshold?: number
          auto_screen_uploads?: boolean
          avatar_url?: string | null
          business_address?: string | null
          business_reg_number?: string | null
          click_domain?: string | null
          company?: string | null
          contact_email?: string | null
          created_at?: string
          credit_balance?: number
          email?: string | null
          full_name?: string | null
          gorgias_api_key_enc?: string | null
          gorgias_domain?: string | null
          gorgias_email?: string | null
          gorgias_enabled?: boolean
          growth_goal?: string | null
          id: string
          industry?: string | null
          is_seller?: boolean
          last_seen_at?: string | null
          last_seen_city?: string | null
          last_seen_country?: string | null
          last_seen_ip?: string | null
          last_seen_region?: string | null
          legal_business_name?: string | null
          monthly_volume_estimate?: number | null
          onboarding_status?: string
          opt_in_description?: string | null
          opt_in_screenshot_url?: string | null
          phone?: string | null
          policies_accepted?: Json | null
          policies_accepted_version?: string | null
          privacy_policy_url?: string | null
          sample_message?: string | null
          seller_balance?: number
          seller_lifetime_earnings?: number
          sending_suspended_at?: string | null
          sending_suspended_reason?: string | null
          signup_campaign?: string | null
          signup_city?: string | null
          signup_country?: string | null
          signup_ip?: string | null
          signup_medium?: string | null
          signup_region?: string | null
          signup_session_id?: string | null
          signup_source?: string | null
          smart_sending_enabled?: boolean
          smart_sending_hours?: number
          sms_consent_disclosures_confirmed_at?: string | null
          sms_consent_disclosures_version?: string | null
          sms_target_countries?: string[] | null
          suspended_at?: string | null
          team_size?: string | null
          telnyx_messaging_profile_created_at?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          telnyx_phone_number?: string | null
          terms_accepted_at?: string | null
          terms_url?: string | null
          tollfree_setup_fee_due_cents?: number
          tollfree_setup_fee_paid_at?: string | null
          tos_current_version_accepted?: string | null
          updated_at?: string
          use_case_description?: string | null
          warnings_counted_from?: string | null
          website_url?: string | null
        }
        Update: {
          auto_recharge_amount?: number
          auto_recharge_enabled?: boolean
          auto_recharge_threshold?: number
          auto_screen_uploads?: boolean
          avatar_url?: string | null
          business_address?: string | null
          business_reg_number?: string | null
          click_domain?: string | null
          company?: string | null
          contact_email?: string | null
          created_at?: string
          credit_balance?: number
          email?: string | null
          full_name?: string | null
          gorgias_api_key_enc?: string | null
          gorgias_domain?: string | null
          gorgias_email?: string | null
          gorgias_enabled?: boolean
          growth_goal?: string | null
          id?: string
          industry?: string | null
          is_seller?: boolean
          last_seen_at?: string | null
          last_seen_city?: string | null
          last_seen_country?: string | null
          last_seen_ip?: string | null
          last_seen_region?: string | null
          legal_business_name?: string | null
          monthly_volume_estimate?: number | null
          onboarding_status?: string
          opt_in_description?: string | null
          opt_in_screenshot_url?: string | null
          phone?: string | null
          policies_accepted?: Json | null
          policies_accepted_version?: string | null
          privacy_policy_url?: string | null
          sample_message?: string | null
          seller_balance?: number
          seller_lifetime_earnings?: number
          sending_suspended_at?: string | null
          sending_suspended_reason?: string | null
          signup_campaign?: string | null
          signup_city?: string | null
          signup_country?: string | null
          signup_ip?: string | null
          signup_medium?: string | null
          signup_region?: string | null
          signup_session_id?: string | null
          signup_source?: string | null
          smart_sending_enabled?: boolean
          smart_sending_hours?: number
          sms_consent_disclosures_confirmed_at?: string | null
          sms_consent_disclosures_version?: string | null
          sms_target_countries?: string[] | null
          suspended_at?: string | null
          team_size?: string | null
          telnyx_messaging_profile_created_at?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          telnyx_phone_number?: string | null
          terms_accepted_at?: string | null
          terms_url?: string | null
          tollfree_setup_fee_due_cents?: number
          tollfree_setup_fee_paid_at?: string | null
          tos_current_version_accepted?: string | null
          updated_at?: string
          use_case_description?: string | null
          warnings_counted_from?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      admin_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_report_cache: {
        Row: {
          computed_at: string
          key: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          key: string
          payload: NonNullable<Json>
        }
        Update: {
          computed_at?: string
          key?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      announcement_receipts: {
        Row: {
          account_id: string
          announcement_id: string
          clicked_at: string | null
          dismissed_at: string | null
          id: string
          seen_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          announcement_id: string
          clicked_at?: string | null
          dismissed_at?: string | null
          id?: string
          seen_at?: string
        }
        Update: {
          account_id?: string
          announcement_id?: string
          clicked_at?: string | null
          dismissed_at?: string | null
          id?: string
          seen_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_receipts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_receipts_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "lifecycle_announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      api_access_requests: {
        Row: {
          account_id: string
          admin_note: string | null
          company_name: string
          created_at: string
          expected_monthly_volume: number | null
          id: string
          reason: string
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          use_case: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_note?: string | null
          company_name: string
          created_at?: string
          expected_monthly_volume?: number | null
          id?: string
          reason: string
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          use_case: string
          website?: string | null
        }
        Update: {
          account_id?: string
          admin_note?: string | null
          company_name?: string
          created_at?: string
          expected_monthly_volume?: number | null
          id?: string
          reason?: string
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          use_case?: string
          website?: string | null
        }
        Relationships: []
      }
      api_batches: {
        Row: {
          accepted_count: number
          account_id: string
          api_key_id: string
          campaign_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          recipient_count: number
          rejected_count: number
        }
        ComputedFields: never
        Insert: {
          accepted_count?: number
          account_id: string
          api_key_id: string
          campaign_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          recipient_count?: number
          rejected_count?: number
        }
        Update: {
          accepted_count?: number
          account_id?: string
          api_key_id?: string
          campaign_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          recipient_count?: number
          rejected_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_batches_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_batches_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "workspace_api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_batches_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      api_idempotency_records: {
        Row: {
          account_id: string
          api_key_id: string
          created_at: string
          expires_at: string
          id: string
          idempotency_key: string
          request_hash: string
          response_body: Json | null
          response_status: number | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          api_key_id: string
          created_at?: string
          expires_at?: string
          id?: string
          idempotency_key: string
          request_hash: string
          response_body?: Json | null
          response_status?: number | null
        }
        Update: {
          account_id?: string
          api_key_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          idempotency_key?: string
          request_hash?: string
          response_body?: Json | null
          response_status?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_idempotency_records_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_idempotency_records_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "workspace_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_request_log: {
        Row: {
          account_id: string
          api_key_id: string
          created_at: string
          id: string
          method: string
          path: string
          request_id: string
          response_status: number | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          api_key_id: string
          created_at?: string
          id?: string
          method: string
          path: string
          request_id: string
          response_status?: number | null
        }
        Update: {
          account_id?: string
          api_key_id?: string
          created_at?: string
          id?: string
          method?: string
          path?: string
          request_id?: string
          response_status?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_request_log_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_request_log_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "workspace_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_webhook_delivery_attempts: {
        Row: {
          account_id: string
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error: string | null
          event_id: string
          id: string
          response_body: string | null
          response_status: number | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempt_number: number
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          event_id: string
          id?: string
          response_body?: string | null
          response_status?: number | null
        }
        Update: {
          account_id?: string
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          event_id?: string
          id?: string
          response_body?: string | null
          response_status?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_webhook_delivery_attempts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_webhook_delivery_attempts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "api_webhook_events"
            referencedColumns: ["id"]
          },
        ]
      }
      api_webhook_endpoints: {
        Row: {
          account_id: string
          active: boolean
          created_at: string
          created_by: string | null
          events: string[]
          id: string
          last_failure_at: string | null
          last_success_at: string | null
          name: string
          secret_ciphertext: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          active?: boolean
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          last_failure_at?: string | null
          last_success_at?: string | null
          name: string
          secret_ciphertext: string
          updated_at?: string
          url: string
        }
        Update: {
          account_id?: string
          active?: boolean
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          last_failure_at?: string | null
          last_success_at?: string | null
          name?: string
          secret_ciphertext?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_webhook_endpoints_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      api_webhook_events: {
        Row: {
          account_id: string
          attempt_count: number
          available_at: string
          created_at: string
          delivered_at: string | null
          endpoint_id: string
          event_type: string
          id: string
          last_error: string | null
          payload: NonNullable<Json>
          resource_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempt_count?: number
          available_at?: string
          created_at?: string
          delivered_at?: string | null
          endpoint_id: string
          event_type: string
          id?: string
          last_error?: string | null
          payload: NonNullable<Json>
          resource_id?: string | null
          status?: string
        }
        Update: {
          account_id?: string
          attempt_count?: number
          available_at?: string
          created_at?: string
          delivered_at?: string | null
          endpoint_id?: string
          event_type?: string
          id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          resource_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_webhook_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_webhook_events_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "api_webhook_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      app_actions: {
        Row: {
          app_id: string
          canonical_entity: string | null
          description: string | null
          id: string
          input_schema: NonNullable<Json>
          name: string
          output_schema: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          canonical_entity?: string | null
          description?: string | null
          id?: string
          input_schema?: NonNullable<Json>
          name: string
          output_schema?: NonNullable<Json>
          slug: string
        }
        Update: {
          app_id?: string
          canonical_entity?: string | null
          description?: string | null
          id?: string
          input_schema?: NonNullable<Json>
          name?: string
          output_schema?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_actions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      app_connections: {
        Row: {
          connection_name: string | null
          created_at: string
          credentials_encrypted: string | null
          external_account_id: string | null
          external_account_label: string | null
          id: string
          installation_id: string
          last_error: string | null
          last_synced_at: string | null
          scopes: string[]
          settings: NonNullable<Json>
          status: string
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connection_name?: string | null
          created_at?: string
          credentials_encrypted?: string | null
          external_account_id?: string | null
          external_account_label?: string | null
          id?: string
          installation_id: string
          last_error?: string | null
          last_synced_at?: string | null
          scopes?: string[]
          settings?: NonNullable<Json>
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          connection_name?: string | null
          created_at?: string
          credentials_encrypted?: string | null
          external_account_id?: string | null
          external_account_label?: string | null
          id?: string
          installation_id?: string
          last_error?: string | null
          last_synced_at?: string | null
          scopes?: string[]
          settings?: NonNullable<Json>
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_connections_installation_id_fkey"
            columns: ["installation_id"]
            isOneToOne: false
            referencedRelation: "app_installations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_features: {
        Row: {
          app_id: string
          description: string | null
          icon: string | null
          id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          description?: string | null
          icon?: string | null
          id?: string
          sort_order?: number
          title: string
        }
        Update: {
          app_id?: string
          description?: string | null
          icon?: string | null
          id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_features_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_installations: {
        Row: {
          app_id: string
          created_at: string
          id: string
          installed_at: string
          settings: NonNullable<Json>
          status: string
          uninstalled_at: string | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          id?: string
          installed_at?: string
          settings?: NonNullable<Json>
          status?: string
          uninstalled_at?: string | null
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          app_id?: string
          created_at?: string
          id?: string
          installed_at?: string
          settings?: NonNullable<Json>
          status?: string
          uninstalled_at?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_installations_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_oauth_states: {
        Row: {
          app_id: string
          code_verifier: string | null
          created_at: string
          redirect_to: string | null
          state: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          code_verifier?: string | null
          created_at?: string
          redirect_to?: string | null
          state: string
          user_id: string
          workspace_id: string
        }
        Update: {
          app_id?: string
          code_verifier?: string | null
          created_at?: string
          redirect_to?: string | null
          state?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_oauth_states_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_reviews: {
        Row: {
          app_id: string
          author_name: string | null
          created_at: string
          id: string
          rating: number
          review: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          author_name?: string | null
          created_at?: string
          id?: string
          rating: number
          review?: string | null
          status?: string
          user_id: string
        }
        Update: {
          app_id?: string
          author_name?: string | null
          created_at?: string
          id?: string
          rating?: number
          review?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_reviews_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_triggers: {
        Row: {
          app_id: string
          canonical_entity: string | null
          description: string | null
          id: string
          name: string
          payload_schema: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          canonical_entity?: string | null
          description?: string | null
          id?: string
          name: string
          payload_schema?: NonNullable<Json>
          slug: string
        }
        Update: {
          app_id?: string
          canonical_entity?: string | null
          description?: string | null
          id?: string
          name?: string
          payload_schema?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_triggers_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          reconnect_required: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          reconnect_required?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          reconnect_required?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_versions: {
        Row: {
          app_id: string
          changelog: string | null
          created_at: string
          id: string
          status: string
          version: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          changelog?: string | null
          created_at?: string
          id?: string
          status?: string
          version: string
        }
        Update: {
          app_id?: string
          changelog?: string | null
          created_at?: string
          id?: string
          status?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_versions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      apps: {
        Row: {
          accent_color: string | null
          auth_config: NonNullable<Json>
          auth_type: string
          banner_url: string | null
          category_id: string | null
          created_at: string
          developer_id: string
          documentation_url: string | null
          id: string
          install_count: number
          is_featured: boolean
          keywords: string[]
          logo_url: string | null
          long_description: string | null
          name: string
          pricing_type: string
          privacy_url: string | null
          published_at: string | null
          rating: number
          review_notes: string | null
          setup_guide: string | null
          short_description: string | null
          slug: string
          status: string
          submitted_at: string | null
          tagline: string | null
          terms_url: string | null
          updated_at: string
          version: string
          visibility: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          auth_config?: NonNullable<Json>
          auth_type?: string
          banner_url?: string | null
          category_id?: string | null
          created_at?: string
          developer_id: string
          documentation_url?: string | null
          id?: string
          install_count?: number
          is_featured?: boolean
          keywords?: string[]
          logo_url?: string | null
          long_description?: string | null
          name: string
          pricing_type?: string
          privacy_url?: string | null
          published_at?: string | null
          rating?: number
          review_notes?: string | null
          setup_guide?: string | null
          short_description?: string | null
          slug: string
          status?: string
          submitted_at?: string | null
          tagline?: string | null
          terms_url?: string | null
          updated_at?: string
          version?: string
          visibility?: string
          website_url?: string | null
        }
        Update: {
          accent_color?: string | null
          auth_config?: NonNullable<Json>
          auth_type?: string
          banner_url?: string | null
          category_id?: string | null
          created_at?: string
          developer_id?: string
          documentation_url?: string | null
          id?: string
          install_count?: number
          is_featured?: boolean
          keywords?: string[]
          logo_url?: string | null
          long_description?: string | null
          name?: string
          pricing_type?: string
          privacy_url?: string | null
          published_at?: string | null
          rating?: number
          review_notes?: string | null
          setup_guide?: string | null
          short_description?: string | null
          slug?: string
          status?: string
          submitted_at?: string | null
          tagline?: string | null
          terms_url?: string | null
          updated_at?: string
          version?: string
          visibility?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apps_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "app_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apps_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_operations: {
        Row: {
          account_id: string
          arguments: NonNullable<Json>
          created_at: string
          expires_at: string
          id: string
          kind: string
          outcome: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          arguments: NonNullable<Json>
          created_at?: string
          expires_at?: string
          id?: string
          kind: string
          outcome?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          account_id?: string
          arguments?: NonNullable<Json>
          created_at?: string
          expires_at?: string
          id?: string
          kind?: string
          outcome?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      assisted_number_requests: {
        Row: {
          account_id: string
          admin_notes: string | null
          charged_at: string
          country: string
          created_at: string
          fee_usd: number
          id: string
          number_type: string
          purpose: string
          requested_by: string
          requested_number: string
          reviewed_by: string | null
          status: string
          target_at: string
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_notes?: string | null
          charged_at?: string
          country: string
          created_at?: string
          fee_usd?: number
          id?: string
          number_type: string
          purpose: string
          requested_by: string
          requested_number: string
          reviewed_by?: string | null
          status?: string
          target_at?: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          admin_notes?: string | null
          charged_at?: string
          country?: string
          created_at?: string
          fee_usd?: number
          id?: string
          number_type?: string
          purpose?: string
          requested_by?: string
          requested_number?: string
          reviewed_by?: string | null
          status?: string
          target_at?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assisted_number_requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assisted_number_requests_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      authority_assets: {
        Row: {
          asset_type: string
          created_at: string
          data_source: string | null
          date_range: string | null
          distribution_plan: string | null
          id: string
          is_research: boolean
          limitations: string | null
          methodology: string | null
          name: string
          notes: string | null
          outreach_angle: string | null
          page_path: string | null
          potential_audience: string | null
          problem_solved: string | null
          related_product: string | null
          sample_size: string | null
          status: Database["public"]["Enums"]["authority_asset_status"]
          target_audience: string | null
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_type?: string
          created_at?: string
          data_source?: string | null
          date_range?: string | null
          distribution_plan?: string | null
          id?: string
          is_research?: boolean
          limitations?: string | null
          methodology?: string | null
          name: string
          notes?: string | null
          outreach_angle?: string | null
          page_path?: string | null
          potential_audience?: string | null
          problem_solved?: string | null
          related_product?: string | null
          sample_size?: string | null
          status?: Database["public"]["Enums"]["authority_asset_status"]
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
        }
        Update: {
          asset_type?: string
          created_at?: string
          data_source?: string | null
          date_range?: string | null
          distribution_plan?: string | null
          id?: string
          is_research?: boolean
          limitations?: string | null
          methodology?: string | null
          name?: string
          notes?: string | null
          outreach_angle?: string | null
          page_path?: string | null
          potential_audience?: string | null
          problem_solved?: string | null
          related_product?: string | null
          sample_size?: string | null
          status?: Database["public"]["Enums"]["authority_asset_status"]
          target_audience?: string | null
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      authority_brand_profile: {
        Row: {
          brand_name: string
          company_info: string | null
          created_at: string
          id: string
          key_features: NonNullable<Json>
          logo_url: string | null
          long_description: string | null
          medium_description: string | null
          primary_categories: NonNullable<Json>
          screenshots: NonNullable<Json>
          short_description: string | null
          singleton: boolean
          social_profiles: NonNullable<Json>
          tagline: string | null
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name?: string
          company_info?: string | null
          created_at?: string
          id?: string
          key_features?: NonNullable<Json>
          logo_url?: string | null
          long_description?: string | null
          medium_description?: string | null
          primary_categories?: NonNullable<Json>
          screenshots?: NonNullable<Json>
          short_description?: string | null
          singleton?: boolean
          social_profiles?: NonNullable<Json>
          tagline?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          brand_name?: string
          company_info?: string | null
          created_at?: string
          id?: string
          key_features?: NonNullable<Json>
          logo_url?: string | null
          long_description?: string | null
          medium_description?: string | null
          primary_categories?: NonNullable<Json>
          screenshots?: NonNullable<Json>
          short_description?: string | null
          singleton?: boolean
          social_profiles?: NonNullable<Json>
          tagline?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      authority_directories: {
        Row: {
          account_owner: string | null
          category: string | null
          created_at: string
          description_used: string | null
          id: string
          last_updated_at: string | null
          listing_url: string | null
          logo_uploaded: boolean
          notes: string | null
          platform: string
          platform_url: string | null
          quality: Database["public"]["Enums"]["authority_quality"]
          screenshots_uploaded: boolean
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_owner?: string | null
          category?: string | null
          created_at?: string
          description_used?: string | null
          id?: string
          last_updated_at?: string | null
          listing_url?: string | null
          logo_uploaded?: boolean
          notes?: string | null
          platform: string
          platform_url?: string | null
          quality?: Database["public"]["Enums"]["authority_quality"]
          screenshots_uploaded?: boolean
          status?: string
          updated_at?: string
        }
        Update: {
          account_owner?: string | null
          category?: string | null
          created_at?: string
          description_used?: string | null
          id?: string
          last_updated_at?: string | null
          listing_url?: string | null
          logo_uploaded?: boolean
          notes?: string | null
          platform?: string
          platform_url?: string | null
          quality?: Database["public"]["Enums"]["authority_quality"]
          screenshots_uploaded?: boolean
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      authority_distribution: {
        Row: {
          adapted_copy: string | null
          asset_id: string | null
          channel: string
          content_piece: string
          created_at: string
          id: string
          performance_notes: string | null
          post_format: string | null
          scheduled_for: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adapted_copy?: string | null
          asset_id?: string | null
          channel: string
          content_piece: string
          created_at?: string
          id?: string
          performance_notes?: string | null
          post_format?: string | null
          scheduled_for?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          adapted_copy?: string | null
          asset_id?: string | null
          channel?: string
          content_piece?: string
          created_at?: string
          id?: string
          performance_notes?: string | null
          post_format?: string | null
          scheduled_for?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "authority_distribution_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "authority_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      authority_mentions: {
        Row: {
          created_at: string
          found_at: string
          id: string
          link_state: Database["public"]["Enums"]["authority_mention_link"]
          notes: string | null
          opportunity_id: string | null
          relevant: boolean | null
          review_status: string
          sentiment: Database["public"]["Enums"]["authority_sentiment"]
          source_name: string
          source_url: string
          suggested_target_page: string | null
          term: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          found_at?: string
          id?: string
          link_state?: Database["public"]["Enums"]["authority_mention_link"]
          notes?: string | null
          opportunity_id?: string | null
          relevant?: boolean | null
          review_status?: string
          sentiment?: Database["public"]["Enums"]["authority_sentiment"]
          source_name: string
          source_url: string
          suggested_target_page?: string | null
          term?: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          found_at?: string
          id?: string
          link_state?: Database["public"]["Enums"]["authority_mention_link"]
          notes?: string | null
          opportunity_id?: string | null
          relevant?: boolean | null
          review_status?: string
          sentiment?: Database["public"]["Enums"]["authority_sentiment"]
          source_name?: string
          source_url?: string
          suggested_target_page?: string | null
          term?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "authority_mentions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "authority_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      authority_opportunities: {
        Row: {
          contact_method: string | null
          contact_person: string | null
          created_at: string
          created_by: string | null
          domain_relevance: string | null
          id: string
          last_contact_at: string | null
          notes: string | null
          opportunity_type: Database["public"]["Enums"]["authority_opp_type"]
          pitch_draft: string | null
          priority_score: number
          proposed_value: string | null
          quality: Database["public"]["Enums"]["authority_quality"]
          quality_answers: NonNullable<Json>
          quality_notes: NonNullable<Json>
          stage: Database["public"]["Enums"]["authority_stage"]
          target_page: string | null
          topic: string | null
          updated_at: string
          website_name: string
          website_type: string | null
          website_url: string
        }
        ComputedFields: never
        Insert: {
          contact_method?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          domain_relevance?: string | null
          id?: string
          last_contact_at?: string | null
          notes?: string | null
          opportunity_type?: Database["public"]["Enums"]["authority_opp_type"]
          pitch_draft?: string | null
          priority_score?: number
          proposed_value?: string | null
          quality?: Database["public"]["Enums"]["authority_quality"]
          quality_answers?: NonNullable<Json>
          quality_notes?: NonNullable<Json>
          stage?: Database["public"]["Enums"]["authority_stage"]
          target_page?: string | null
          topic?: string | null
          updated_at?: string
          website_name: string
          website_type?: string | null
          website_url: string
        }
        Update: {
          contact_method?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          domain_relevance?: string | null
          id?: string
          last_contact_at?: string | null
          notes?: string | null
          opportunity_type?: Database["public"]["Enums"]["authority_opp_type"]
          pitch_draft?: string | null
          priority_score?: number
          proposed_value?: string | null
          quality?: Database["public"]["Enums"]["authority_quality"]
          quality_answers?: NonNullable<Json>
          quality_notes?: NonNullable<Json>
          stage?: Database["public"]["Enums"]["authority_stage"]
          target_page?: string | null
          topic?: string | null
          updated_at?: string
          website_name?: string
          website_type?: string | null
          website_url?: string
        }
        Relationships: []
      }
      authority_outreach_log: {
        Row: {
          channel: string | null
          created_at: string
          created_by: string | null
          direction: string
          id: string
          occurred_at: string
          opportunity_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          occurred_at?: string
          opportunity_id: string
          summary: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          occurred_at?: string
          opportunity_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "authority_outreach_log_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "authority_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      authority_partners: {
        Row: {
          benefits: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          integration_app_slug: string | null
          integration_summary: string | null
          logo_url: string | null
          name: string
          published: boolean
          related_links: NonNullable<Json>
          relationship: string | null
          short_description: string | null
          slug: string
          updated_at: string
          use_cases: NonNullable<Json>
          verified: boolean
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          integration_app_slug?: string | null
          integration_summary?: string | null
          logo_url?: string | null
          name: string
          published?: boolean
          related_links?: NonNullable<Json>
          relationship?: string | null
          short_description?: string | null
          slug: string
          updated_at?: string
          use_cases?: NonNullable<Json>
          verified?: boolean
          website_url?: string | null
        }
        Update: {
          benefits?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          integration_app_slug?: string | null
          integration_summary?: string | null
          logo_url?: string | null
          name?: string
          published?: boolean
          related_links?: NonNullable<Json>
          relationship?: string | null
          short_description?: string | null
          slug?: string
          updated_at?: string
          use_cases?: NonNullable<Json>
          verified?: boolean
          website_url?: string | null
        }
        Relationships: []
      }
      authority_referrals: {
        Row: {
          created_at: string
          engaged_visitors: number
          id: string
          landing_page: string | null
          notes: string | null
          opportunity_id: string | null
          period_end: string | null
          period_start: string | null
          product_views: number
          signups: number
          source_name: string
          source_type: string
          source_url: string | null
          updated_at: string
          visitors: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          engaged_visitors?: number
          id?: string
          landing_page?: string | null
          notes?: string | null
          opportunity_id?: string | null
          period_end?: string | null
          period_start?: string | null
          product_views?: number
          signups?: number
          source_name: string
          source_type?: string
          source_url?: string | null
          updated_at?: string
          visitors?: number
        }
        Update: {
          created_at?: string
          engaged_visitors?: number
          id?: string
          landing_page?: string | null
          notes?: string | null
          opportunity_id?: string | null
          period_end?: string | null
          period_start?: string | null
          product_views?: number
          signups?: number
          source_name?: string
          source_type?: string
          source_url?: string | null
          updated_at?: string
          visitors?: number
        }
        Relationships: [
          {
            foreignKeyName: "authority_referrals_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "authority_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_connections: {
        Row: {
          account_id: string
          automation_id: string
          created_at: string
          edge_key: string
          id: string
          source_handle: string | null
          source_node_key: string
          target_handle: string | null
          target_node_key: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          automation_id: string
          created_at?: string
          edge_key: string
          id?: string
          source_handle?: string | null
          source_node_key: string
          target_handle?: string | null
          target_node_key: string
        }
        Update: {
          account_id?: string
          automation_id?: string
          created_at?: string
          edge_key?: string
          id?: string
          source_handle?: string | null
          source_node_key?: string
          target_handle?: string | null
          target_node_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_connections_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_connections_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_nodes: {
        Row: {
          account_id: string
          automation_id: string
          configuration: NonNullable<Json>
          created_at: string
          disabled: boolean
          id: string
          label: string
          node_key: string
          position: NonNullable<Json>
          type: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          automation_id: string
          configuration?: NonNullable<Json>
          created_at?: string
          disabled?: boolean
          id?: string
          label?: string
          node_key: string
          position?: NonNullable<Json>
          type: string
        }
        Update: {
          account_id?: string
          automation_id?: string
          configuration?: NonNullable<Json>
          created_at?: string
          disabled?: boolean
          id?: string
          label?: string
          node_key?: string
          position?: NonNullable<Json>
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_nodes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_nodes_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_run_events: {
        Row: {
          account_id: string
          automation_id: string
          created_at: string
          detail: string | null
          id: string
          node_key: string | null
          node_type: string | null
          outcome: string
          run_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          automation_id: string
          created_at?: string
          detail?: string | null
          id?: string
          node_key?: string | null
          node_type?: string | null
          outcome: string
          run_id: string
        }
        Update: {
          account_id?: string
          automation_id?: string
          created_at?: string
          detail?: string | null
          id?: string
          node_key?: string | null
          node_type?: string | null
          outcome?: string
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_run_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_run_events_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_run_events_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          account_id: string
          automation_id: string
          completed_at: string | null
          context: NonNullable<Json>
          current_node_key: string | null
          entered_at: string
          id: string
          last_error: string | null
          phone_e164: string
          profile_id: string | null
          status: string
          steps_run: number
          updated_at: string
          wait_until: string | null
          waiting_for: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          automation_id: string
          completed_at?: string | null
          context?: NonNullable<Json>
          current_node_key?: string | null
          entered_at?: string
          id?: string
          last_error?: string | null
          phone_e164: string
          profile_id?: string | null
          status?: string
          steps_run?: number
          updated_at?: string
          wait_until?: string | null
          waiting_for?: string | null
        }
        Update: {
          account_id?: string
          automation_id?: string
          completed_at?: string | null
          context?: NonNullable<Json>
          current_node_key?: string | null
          entered_at?: string
          id?: string
          last_error?: string | null
          phone_e164?: string
          profile_id?: string | null
          status?: string
          steps_run?: number
          updated_at?: string
          wait_until?: string | null
          waiting_for?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          account_id: string
          activated_at: string | null
          created_at: string
          id: string
          name: string
          source_template: string | null
          source_template_version: string | null
          status: string
          updated_at: string
          viewport: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          account_id: string
          activated_at?: string | null
          created_at?: string
          id?: string
          name?: string
          source_template?: string | null
          source_template_version?: string | null
          status?: string
          updated_at?: string
          viewport?: NonNullable<Json>
        }
        Update: {
          account_id?: string
          activated_at?: string | null
          created_at?: string
          id?: string
          name?: string
          source_template?: string | null
          source_template_version?: string | null
          status?: string
          updated_at?: string
          viewport?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "automations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_settings: {
        Row: {
          default_currency: string
          id: boolean
          payoneer_instructions: string | null
          payoneer_payee_email: string | null
          payoneer_payee_name: string | null
          updated_at: string
          usd_to_ngn_rate: number
        }
        ComputedFields: never
        Insert: {
          default_currency?: string
          id?: boolean
          payoneer_instructions?: string | null
          payoneer_payee_email?: string | null
          payoneer_payee_name?: string | null
          updated_at?: string
          usd_to_ngn_rate?: number
        }
        Update: {
          default_currency?: string
          id?: boolean
          payoneer_instructions?: string | null
          payoneer_payee_email?: string | null
          payoneer_payee_name?: string | null
          updated_at?: string
          usd_to_ngn_rate?: number
        }
        Relationships: []
      }
      blocked_domains: {
        Row: {
          allowed_by_accounts: string[]
          created_at: string
          domain: string
          id: string
          is_shortener: boolean
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_by_accounts?: string[]
          created_at?: string
          domain: string
          id?: string
          is_shortener?: boolean
          reason?: string | null
        }
        Update: {
          allowed_by_accounts?: string[]
          created_at?: string
          domain?: string
          id?: string
          is_shortener?: boolean
          reason?: string | null
        }
        Relationships: []
      }
      blog_agent_keys: {
        Row: {
          created_at: string
          created_by: string
          id: string
          key_hash: string
          key_hint: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          key_hash: string
          key_hint: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          key_hash?: string
          key_hint?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
        }
        Relationships: []
      }
      blog_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          post_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          post_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          post_id?: string | null
        }
        Relationships: []
      }
      blog_categories: {
        Row: {
          archived: boolean
          created_at: string
          description: string
          id: string
          image_url: string | null
          meta_description: string | null
          name: string
          seo_title: string | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          meta_description?: string | null
          name: string
          seo_title?: string | null
          slug: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          meta_description?: string | null
          name?: string
          seo_title?: string | null
          slug?: string
        }
        Relationships: []
      }
      blog_redirects: {
        Row: {
          created_at: string
          old_slug: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          old_slug: string
          post_id: string
        }
        Update: {
          created_at?: string
          old_slug?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_redirects_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "content_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_revisions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          post_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          post_id: string
          snapshot: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          post_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "blog_revisions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "content_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_settings: {
        Row: {
          cta_label: string
          cta_url: string
          description: string
          id: boolean
          newsletter_enabled: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          cta_label?: string
          cta_url?: string
          description?: string
          id?: boolean
          newsletter_enabled?: boolean
          title?: string
        }
        Update: {
          cta_label?: string
          cta_url?: string
          description?: string
          id?: boolean
          newsletter_enabled?: boolean
          title?: string
        }
        Relationships: []
      }
      blog_staff: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      blog_subscriptions: {
        Row: {
          consent_text: string
          consented_at: string
          email: string
          id: string
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          consent_text: string
          consented_at?: string
          email: string
          id?: string
          source?: string
          status?: string
        }
        Update: {
          consent_text?: string
          consented_at?: string
          email?: string
          id?: string
          source?: string
          status?: string
        }
        Relationships: []
      }
      campaign_spam_email_outbox: {
        Row: {
          account_id: string
          attempts: number
          campaign_id: string
          created_at: string
          id: string
          last_error: string | null
          next_retry_at: string | null
          payload: Json | null
          queue_message_id: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempts?: number
          campaign_id: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload?: Json | null
          queue_message_id?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          attempts?: number
          campaign_id?: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload?: Json | null
          queue_message_id?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_spam_email_outbox_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaign_spam_incidents"
            referencedColumns: ["campaign_id"]
          },
        ]
      }
      campaign_spam_incidents: {
        Row: {
          account_id: string
          campaign_id: string
          created_at: string
          finalized: number
          kind: string
          paused: boolean
          recipient_email: string | null
          remaining_count: number | null
          spam: number
          submission_state: string
          submitted_count: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          campaign_id: string
          created_at?: string
          finalized: number
          kind: string
          paused: boolean
          recipient_email?: string | null
          remaining_count?: number | null
          spam: number
          submission_state: string
          submitted_count: number
        }
        Update: {
          account_id?: string
          campaign_id?: string
          created_at?: string
          finalized?: number
          kind?: string
          paused?: boolean
          recipient_email?: string | null
          remaining_count?: number | null
          spam?: number
          submission_state?: string
          submitted_count?: number
        }
        Relationships: []
      }
      campaign_spam_monitors: {
        Row: {
          account_id: string
          campaign_id: string
          enrolled_at: string
          expected_total: number | null
          finalized_count: number
          spam_count: number
          state: string
          submitted_count: number
          updated_at: string
          waiting_since: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          campaign_id: string
          enrolled_at?: string
          expected_total?: number | null
          finalized_count?: number
          spam_count?: number
          state?: string
          submitted_count?: number
          updated_at?: string
          waiting_since?: string | null
        }
        Update: {
          account_id?: string
          campaign_id?: string
          enrolled_at?: string
          expected_total?: number | null
          finalized_count?: number
          spam_count?: number
          state?: string
          submitted_count?: number
          updated_at?: string
          waiting_since?: string | null
        }
        Relationships: []
      }
      campaign_spam_receipt_invalidations: {
        Row: {
          campaign_id: string
          id: string
          message_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          message_id: string
        }
        Update: {
          campaign_id?: string
          id?: string
          message_id?: string
        }
        Relationships: []
      }
      campaign_spam_receipts: {
        Row: {
          campaign_id: string
          error_code: string | null
          finalized_at: string | null
          message_id: string
          provider_message_id: string
          provider_status: string | null
          recorded_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          error_code?: string | null
          finalized_at?: string | null
          message_id: string
          provider_message_id: string
          provider_status?: string | null
          recorded_at?: string
        }
        Update: {
          campaign_id?: string
          error_code?: string | null
          finalized_at?: string | null
          message_id?: string
          provider_message_id?: string
          provider_status?: string | null
          recorded_at?: string
        }
        Relationships: []
      }
      campaign_spam_reservations: {
        Row: {
          attempt_number: number
          campaign_id: string
          message_id: string
          reserved_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_number: number
          campaign_id: string
          message_id: string
          reserved_at?: string
        }
        Update: {
          attempt_number?: number
          campaign_id?: string
          message_id?: string
          reserved_at?: string
        }
        Relationships: []
      }
      campaign_spam_rollout: {
        Row: {
          activated_at: string
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          singleton?: boolean
        }
        Update: {
          activated_at?: string
          singleton?: boolean
        }
        Relationships: []
      }
      campaign_test_sends: {
        Row: {
          created_at: string
          id: string
          to_phone: string
          twilio_sid: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          to_phone: string
          twilio_sid?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          to_phone?: string
          twilio_sid?: string | null
          user_id?: string
        }
        Relationships: []
      }
      campaign_tos_acceptances: {
        Row: {
          accepted_at: string
          campaign_id: string
          id: string
          ip_address: string | null
          tenant_account_id: string
          tos_version: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          campaign_id: string
          id?: string
          ip_address?: string | null
          tenant_account_id: string
          tos_version: string
          user_agent?: string | null
        }
        Update: {
          accepted_at?: string
          campaign_id?: string
          id?: string
          ip_address?: string | null
          tenant_account_id?: string
          tos_version?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_tos_acceptances_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_tos_acceptances_tenant_account_id_fkey"
            columns: ["tenant_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          account_id: string
          audience: NonNullable<Json>
          created_at: string
          first_launched_at: string | null
          id: string
          media_url: string | null
          message_body: string
          name: string
          paused_at: string | null
          paused_reason: string | null
          schedule_at: string | null
          send_mode: string
          sender_map: NonNullable<Json>
          smart_sending_hours: number
          smart_sending_mode: string
          smart_skip_hours: number
          status: string
          track_links: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          audience?: NonNullable<Json>
          created_at?: string
          first_launched_at?: string | null
          id?: string
          media_url?: string | null
          message_body?: string
          name: string
          paused_at?: string | null
          paused_reason?: string | null
          schedule_at?: string | null
          send_mode?: string
          sender_map?: NonNullable<Json>
          smart_sending_hours?: number
          smart_sending_mode?: string
          smart_skip_hours?: number
          status?: string
          track_links?: boolean
          updated_at?: string
        }
        Update: {
          account_id?: string
          audience?: NonNullable<Json>
          created_at?: string
          first_launched_at?: string | null
          id?: string
          media_url?: string | null
          message_body?: string
          name?: string
          paused_at?: string | null
          paused_reason?: string | null
          schedule_at?: string | null
          send_mode?: string
          sender_map?: NonNullable<Json>
          smart_sending_hours?: number
          smart_sending_mode?: string
          smart_skip_hours?: number
          status?: string
          track_links?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      consents: {
        Row: {
          channel: string
          consented_at: string
          created_at: string
          id: string
          profile_id: string
          proof: string | null
          source: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          consented_at?: string
          created_at?: string
          id?: string
          profile_id: string
          proof?: string | null
          source?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          channel?: string
          consented_at?: string
          created_at?: string
          id?: string
          profile_id?: string
          proof?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_import_jobs: {
        Row: {
          account_id: string
          created_at: string
          duplicate_count: number
          file_name: string
          file_size: number | null
          id: string
          inserted_count: number
          invalid_count: number
          list_id: string | null
          mapping: NonNullable<Json>
          processed_rows: number
          status: string
          total_rows: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          duplicate_count?: number
          file_name: string
          file_size?: number | null
          id?: string
          inserted_count?: number
          invalid_count?: number
          list_id?: string | null
          mapping?: NonNullable<Json>
          processed_rows?: number
          status?: string
          total_rows?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          duplicate_count?: number
          file_name?: string
          file_size?: number | null
          id?: string
          inserted_count?: number
          invalid_count?: number
          list_id?: string | null
          mapping?: NonNullable<Json>
          processed_rows?: number
          status?: string
          total_rows?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_import_jobs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_import_jobs_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_lists: {
        Row: {
          account_id: string
          created_at: string
          description: string | null
          id: string
          is_favorite: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_favorite?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_favorite?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_lists_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          ip: string | null
          message: string
          name: string
          status: string
          topic: string
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip?: string | null
          message: string
          name: string
          status?: string
          topic?: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip?: string | null
          message?: string
          name?: string
          status?: string
          topic?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      content_authors: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          expertise: string[]
          id: string
          is_organization: boolean
          links: NonNullable<Json>
          name: string
          slug: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          expertise?: string[]
          id?: string
          is_organization?: boolean
          links?: NonNullable<Json>
          name: string
          slug: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          expertise?: string[]
          id?: string
          is_organization?: boolean
          links?: NonNullable<Json>
          name?: string
          slug?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      content_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          path: string
          props: NonNullable<Json>
          session_id: string | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          path: string
          props?: NonNullable<Json>
          session_id?: string | null
          slug?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          path?: string
          props?: NonNullable<Json>
          session_id?: string | null
          slug?: string | null
        }
        Relationships: []
      }
      content_gaps: {
        Row: {
          audience: string
          created_at: string
          id: string
          notes: string | null
          plan_id: string | null
          post_slug: string | null
          priority: Database["public"]["Enums"]["plan_priority"]
          product: string | null
          question: string
          status: Database["public"]["Enums"]["gap_status"]
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          id?: string
          notes?: string | null
          plan_id?: string | null
          post_slug?: string | null
          priority?: Database["public"]["Enums"]["plan_priority"]
          product?: string | null
          question: string
          status?: Database["public"]["Enums"]["gap_status"]
          topic?: string
          updated_at?: string
        }
        Update: {
          audience?: string
          created_at?: string
          id?: string
          notes?: string | null
          plan_id?: string | null
          post_slug?: string | null
          priority?: Database["public"]["Enums"]["plan_priority"]
          product?: string | null
          question?: string
          status?: Database["public"]["Enums"]["gap_status"]
          topic?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_gaps_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "content_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      content_plans: {
        Row: {
          author_id: string | null
          brief_generated_at: string | null
          cluster_role: Database["public"]["Enums"]["plan_role"]
          content_angle: string | null
          content_goal: string
          content_type: Database["public"]["Enums"]["content_kind"]
          created_at: string
          cta_key: string | null
          depends_on: string[]
          faq_ideas: string[]
          funnel_stage: Database["public"]["Enums"]["plan_funnel"]
          id: string
          industries: string[]
          internal_links: string[]
          key_questions: string[]
          meta_description: string | null
          notes: string | null
          outline: NonNullable<Json>
          post_id: string | null
          primary_keyword: string
          priority: Database["public"]["Enums"]["plan_priority"]
          products: string[]
          scheduled_for: string | null
          score_authority: number
          score_conversion: number
          score_gap: number
          score_intent: number
          score_linking: number
          score_relevance: number
          search_intent: Database["public"]["Enums"]["plan_intent"]
          secondary_keywords: string[]
          status: Database["public"]["Enums"]["plan_status"]
          target_audience: string
          templates: string[]
          title: string
          topic: string
          updated_at: string
          writer_notes: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          brief_generated_at?: string | null
          cluster_role?: Database["public"]["Enums"]["plan_role"]
          content_angle?: string | null
          content_goal?: string
          content_type?: Database["public"]["Enums"]["content_kind"]
          created_at?: string
          cta_key?: string | null
          depends_on?: string[]
          faq_ideas?: string[]
          funnel_stage?: Database["public"]["Enums"]["plan_funnel"]
          id?: string
          industries?: string[]
          internal_links?: string[]
          key_questions?: string[]
          meta_description?: string | null
          notes?: string | null
          outline?: NonNullable<Json>
          post_id?: string | null
          primary_keyword: string
          priority?: Database["public"]["Enums"]["plan_priority"]
          products?: string[]
          scheduled_for?: string | null
          score_authority?: number
          score_conversion?: number
          score_gap?: number
          score_intent?: number
          score_linking?: number
          score_relevance?: number
          search_intent?: Database["public"]["Enums"]["plan_intent"]
          secondary_keywords?: string[]
          status?: Database["public"]["Enums"]["plan_status"]
          target_audience?: string
          templates?: string[]
          title: string
          topic?: string
          updated_at?: string
          writer_notes?: string | null
        }
        Update: {
          author_id?: string | null
          brief_generated_at?: string | null
          cluster_role?: Database["public"]["Enums"]["plan_role"]
          content_angle?: string | null
          content_goal?: string
          content_type?: Database["public"]["Enums"]["content_kind"]
          created_at?: string
          cta_key?: string | null
          depends_on?: string[]
          faq_ideas?: string[]
          funnel_stage?: Database["public"]["Enums"]["plan_funnel"]
          id?: string
          industries?: string[]
          internal_links?: string[]
          key_questions?: string[]
          meta_description?: string | null
          notes?: string | null
          outline?: NonNullable<Json>
          post_id?: string | null
          primary_keyword?: string
          priority?: Database["public"]["Enums"]["plan_priority"]
          products?: string[]
          scheduled_for?: string | null
          score_authority?: number
          score_conversion?: number
          score_gap?: number
          score_intent?: number
          score_linking?: number
          score_relevance?: number
          search_intent?: Database["public"]["Enums"]["plan_intent"]
          secondary_keywords?: string[]
          status?: Database["public"]["Enums"]["plan_status"]
          target_audience?: string
          templates?: string[]
          title?: string
          topic?: string
          updated_at?: string
          writer_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_plans_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "content_authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_plans_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "content_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      content_posts: {
        Row: {
          author_id: string | null
          body: string
          canonical_url: string | null
          content_type: Database["public"]["Enums"]["content_kind"]
          created_at: string
          created_by: string | null
          cta_key: string | null
          cta_label: string | null
          cta_url: string | null
          excerpt: string
          faqs: NonNullable<Json>
          featured: boolean
          featured_image: string | null
          id: string
          image_alt: string | null
          indexable: boolean
          industries: string[]
          last_reviewed_at: string | null
          meta_description: string | null
          next_review_at: string | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          plan_id: string | null
          primary_keyword: string | null
          publish_attempts: number
          publish_error: string | null
          publish_retry_at: string | null
          published_at: string | null
          related_posts: string[]
          related_products: string[]
          related_solutions: string[]
          related_templates: string[]
          review_interval_months: number
          review_notes: string | null
          scheduled_at: string | null
          schema_type: string
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tags: string[]
          title: string
          topic: string
          updated_at: string
          version: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string
          canonical_url?: string | null
          content_type?: Database["public"]["Enums"]["content_kind"]
          created_at?: string
          created_by?: string | null
          cta_key?: string | null
          cta_label?: string | null
          cta_url?: string | null
          excerpt?: string
          faqs?: NonNullable<Json>
          featured?: boolean
          featured_image?: string | null
          id?: string
          image_alt?: string | null
          indexable?: boolean
          industries?: string[]
          last_reviewed_at?: string | null
          meta_description?: string | null
          next_review_at?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          plan_id?: string | null
          primary_keyword?: string | null
          publish_attempts?: number
          publish_error?: string | null
          publish_retry_at?: string | null
          published_at?: string | null
          related_posts?: string[]
          related_products?: string[]
          related_solutions?: string[]
          related_templates?: string[]
          review_interval_months?: number
          review_notes?: string | null
          scheduled_at?: string | null
          schema_type?: string
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[]
          title: string
          topic?: string
          updated_at?: string
          version?: number
          visibility?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          canonical_url?: string | null
          content_type?: Database["public"]["Enums"]["content_kind"]
          created_at?: string
          created_by?: string | null
          cta_key?: string | null
          cta_label?: string | null
          cta_url?: string | null
          excerpt?: string
          faqs?: NonNullable<Json>
          featured?: boolean
          featured_image?: string | null
          id?: string
          image_alt?: string | null
          indexable?: boolean
          industries?: string[]
          last_reviewed_at?: string | null
          meta_description?: string | null
          next_review_at?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          plan_id?: string | null
          primary_keyword?: string | null
          publish_attempts?: number
          publish_error?: string | null
          publish_retry_at?: string | null
          published_at?: string | null
          related_posts?: string[]
          related_products?: string[]
          related_solutions?: string[]
          related_templates?: string[]
          review_interval_months?: number
          review_notes?: string | null
          scheduled_at?: string | null
          schema_type?: string
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[]
          title?: string
          topic?: string
          updated_at?: string
          version?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "content_authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_posts_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "content_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      content_screening_log: {
        Row: {
          account_id: string
          action_taken: string
          blocked_reasons: NonNullable<Json>
          campaign_id: string | null
          context: string | null
          created_at: string
          id: string
          message_text: string
          risk_score: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          action_taken: string
          blocked_reasons?: NonNullable<Json>
          campaign_id?: string | null
          context?: string | null
          created_at?: string
          id?: string
          message_text: string
          risk_score: number
        }
        Update: {
          account_id?: string
          action_taken?: string
          blocked_reasons?: NonNullable<Json>
          campaign_id?: string | null
          context?: string | null
          created_at?: string
          id?: string
          message_text?: string
          risk_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_screening_log_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_screening_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      country_rates: {
        Row: {
          active: boolean
          cost_price: number
          country_code: string
          country_name: string
          created_at: string
          currency: string
          dial_prefix: string
          id: string
          inbound_cost: number
          last_synced_at: string | null
          manual_override: boolean
          markup_percent: number
          mms_cost_multiplier: number
          mms_multiplier: number
          number_type_used: string | null
          passthrough_fee: number
          sell_price: number
          sender_supports_inbound: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cost_price?: number
          country_code: string
          country_name: string
          created_at?: string
          currency?: string
          dial_prefix: string
          id?: string
          inbound_cost?: number
          last_synced_at?: string | null
          manual_override?: boolean
          markup_percent?: number
          mms_cost_multiplier?: number
          mms_multiplier?: number
          number_type_used?: string | null
          passthrough_fee?: number
          sell_price?: number
          sender_supports_inbound?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          cost_price?: number
          country_code?: string
          country_name?: string
          created_at?: string
          currency?: string
          dial_prefix?: string
          id?: string
          inbound_cost?: number
          last_synced_at?: string | null
          manual_override?: boolean
          markup_percent?: number
          mms_cost_multiplier?: number
          mms_multiplier?: number
          number_type_used?: string | null
          passthrough_fee?: number
          sell_price?: number
          sender_supports_inbound?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      credit_packs: {
        Row: {
          created_at: string
          credits: number
          currency: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          is_popular: boolean
          name: string
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits: number
          currency: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_popular?: boolean
          name: string
          price: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          credits?: number
          currency?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_popular?: boolean
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          account_id: string
          amount: number
          balance_after: number
          campaign_id: string | null
          created_at: string
          description: string | null
          id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          balance_after: number
          campaign_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          type: string
        }
        Update: {
          account_id?: string
          amount?: number
          balance_after?: number
          campaign_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transactions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      developer_api_keys: {
        Row: {
          created_at: string
          developer_id: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          developer_id: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          developer_id?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "developer_api_keys_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
        ]
      }
      developers: {
        Row: {
          company_name: string
          created_at: string
          description: string | null
          developer_status: string
          id: string
          is_first_party: boolean
          logo_url: string | null
          support_email: string | null
          updated_at: string
          user_id: string | null
          verification_status: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          description?: string | null
          developer_status?: string
          id?: string
          is_first_party?: boolean
          logo_url?: string | null
          support_email?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: string
          website?: string | null
        }
        Update: {
          company_name?: string
          created_at?: string
          description?: string | null
          developer_status?: string
          id?: string
          is_first_party?: boolean
          logo_url?: string | null
          support_email?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: string
          website?: string | null
        }
        Relationships: []
      }
      dispatch_locks: {
        Row: {
          acquired_at: string
          name: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          name: string
        }
        Update: {
          acquired_at?: string
          name?: string
        }
        Relationships: []
      }
      email_bundles: {
        Row: {
          account_id: string
          contact_limit: number
          email_limit: number | null
          monthly_price: number
          paid_months: number
          period_end: string
          period_start: string
          plan: string
          renew: boolean
          status: string
          updated_at: string
          used: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          contact_limit?: number
          email_limit?: number | null
          monthly_price?: number
          paid_months?: number
          period_end?: string
          period_start?: string
          plan?: string
          renew?: boolean
          status?: string
          updated_at?: string
          used?: number
        }
        Update: {
          account_id?: string
          contact_limit?: number
          email_limit?: number | null
          monthly_price?: number
          paid_months?: number
          period_end?: string
          period_start?: string
          plan?: string
          renew?: boolean
          status?: string
          updated_at?: string
          used?: number
        }
        Relationships: [
          {
            foreignKeyName: "email_bundles_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          account_id: string
          blocks: NonNullable<Json>
          content_mode: string
          created_at: string
          from_email: string
          from_name: string
          html_body: string
          id: string
          last_error: string | null
          list_id: string | null
          name: string
          plain_body: string
          postal_address: string
          preheader: string
          reply_to: string
          schedule_at: string | null
          status: string
          subject: string
          theme: NonNullable<Json>
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          blocks?: NonNullable<Json>
          content_mode?: string
          created_at?: string
          from_email?: string
          from_name?: string
          html_body?: string
          id?: string
          last_error?: string | null
          list_id?: string | null
          name: string
          plain_body?: string
          postal_address?: string
          preheader?: string
          reply_to?: string
          schedule_at?: string | null
          status?: string
          subject?: string
          theme?: NonNullable<Json>
          total?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          blocks?: NonNullable<Json>
          content_mode?: string
          created_at?: string
          from_email?: string
          from_name?: string
          html_body?: string
          id?: string
          last_error?: string | null
          list_id?: string | null
          name?: string
          plain_body?: string
          postal_address?: string
          preheader?: string
          reply_to?: string
          schedule_at?: string | null
          status?: string
          subject?: string
          theme?: NonNullable<Json>
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaigns_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_campaigns_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      email_event_receipts: {
        Row: {
          created_at: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
        }
        Relationships: []
      }
      email_provider_capacity: {
        Row: {
          daily_limit: number
          day: string
          id: boolean
          used: number
        }
        ComputedFields: never
        Insert: {
          daily_limit?: number
          day?: string
          id?: boolean
          used?: number
        }
        Update: {
          daily_limit?: number
          day?: string
          id?: boolean
          used?: number
        }
        Relationships: []
      }
      email_recipients: {
        Row: {
          accepted_at: string | null
          account_id: string
          campaign_id: string
          clicked_at: string | null
          created_at: string
          delivered_at: string | null
          email: string
          first_name: string | null
          id: string
          last_error: string | null
          opened_at: string | null
          profile_id: string | null
          provider_id: string | null
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          account_id: string
          campaign_id: string
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email: string
          first_name?: string | null
          id?: string
          last_error?: string | null
          opened_at?: string | null
          profile_id?: string | null
          provider_id?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          account_id?: string
          campaign_id?: string
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email?: string
          first_name?: string | null
          id?: string
          last_error?: string | null
          opened_at?: string | null
          profile_id?: string | null
          provider_id?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_recipients_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_sending_domains: {
        Row: {
          account_id: string
          created_at: string
          dns_records: NonNullable<Json>
          domain: string
          id: string
          last_checked_at: string | null
          last_error: string | null
          provider_domain_id: number | null
          status: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          dns_records?: NonNullable<Json>
          domain: string
          id?: string
          last_checked_at?: string | null
          last_error?: string | null
          provider_domain_id?: number | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          dns_records?: NonNullable<Json>
          domain?: string
          id?: string
          last_checked_at?: string | null
          last_error?: string | null
          provider_domain_id?: number | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          account_id: string
          created_at: string
          email: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          email: string
          reason: string
        }
        Update: {
          account_id?: string
          created_at?: string
          email?: string
          reason?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          account_id: string | null
          blocks: NonNullable<Json>
          category: string
          content_mode: string
          created_at: string
          created_by: string | null
          html_body: string
          id: string
          name: string
          plain_body: string
          provider_template_id: string | null
          subject: string
          theme: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          blocks?: NonNullable<Json>
          category?: string
          content_mode?: string
          created_at?: string
          created_by?: string | null
          html_body?: string
          id?: string
          name: string
          plain_body?: string
          provider_template_id?: string | null
          subject?: string
          theme?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          blocks?: NonNullable<Json>
          category?: string
          content_mode?: string
          created_at?: string
          created_by?: string | null
          html_body?: string
          id?: string
          name?: string
          plain_body?: string
          provider_template_id?: string | null
          subject?: string
          theme?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          account_id: string | null
          created_at: string
          id: string
          message_id: string | null
          payload: Json | null
          type: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          payload?: Json | null
          type: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          payload?: Json | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_recovery_cases: {
        Row: {
          account_id: string
          admin_notes: string | null
          campaign_ids: string[]
          created_at: string
          created_by: string | null
          currency: string
          disputed_provider_amount: number
          disputed_provider_attempts: number
          evidence: NonNullable<Json>
          evidence_quality: string
          id: string
          provider_credit_received: number
          status: string
          summary: string
          tenant_amount_collected: number
          title: string
          updated_at: string
          verified_funding: number
          verified_tenant_debits: number
          verified_uncovered_tenant_charge: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_notes?: string | null
          campaign_ids?: string[]
          created_at?: string
          created_by?: string | null
          currency?: string
          disputed_provider_amount?: number
          disputed_provider_attempts?: number
          evidence?: NonNullable<Json>
          evidence_quality?: string
          id?: string
          provider_credit_received?: number
          status?: string
          summary?: string
          tenant_amount_collected?: number
          title: string
          updated_at?: string
          verified_funding?: number
          verified_tenant_debits?: number
          verified_uncovered_tenant_charge?: number
        }
        Update: {
          account_id?: string
          admin_notes?: string | null
          campaign_ids?: string[]
          created_at?: string
          created_by?: string | null
          currency?: string
          disputed_provider_amount?: number
          disputed_provider_attempts?: number
          evidence?: NonNullable<Json>
          evidence_quality?: string
          id?: string
          provider_credit_received?: number
          status?: string
          summary?: string
          tenant_amount_collected?: number
          title?: string
          updated_at?: string
          verified_funding?: number
          verified_tenant_debits?: number
          verified_uncovered_tenant_charge?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_recovery_cases_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_claims: {
        Row: {
          account_id: string
          address_line1: string | null
          address_line2: string | null
          admin_notes: string | null
          campaign: string
          carrier: string | null
          city: string | null
          claimed_at: string | null
          country: string | null
          created_at: string
          custom_name: string | null
          delivered_at: string | null
          display_name: string
          first_name: string
          full_name: string | null
          id: string
          invitation_email_id: string | null
          invitation_open_tracking: boolean | null
          invite_sent_at: string | null
          phone: string | null
          postal_code: string | null
          recipient_email: string
          region: string | null
          shipped_at: string | null
          shirt_color: string | null
          shirt_size: string | null
          status: string
          token: string
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          address_line1?: string | null
          address_line2?: string | null
          admin_notes?: string | null
          campaign?: string
          carrier?: string | null
          city?: string | null
          claimed_at?: string | null
          country?: string | null
          created_at?: string
          custom_name?: string | null
          delivered_at?: string | null
          display_name: string
          first_name: string
          full_name?: string | null
          id?: string
          invitation_email_id?: string | null
          invitation_open_tracking?: boolean | null
          invite_sent_at?: string | null
          phone?: string | null
          postal_code?: string | null
          recipient_email: string
          region?: string | null
          shipped_at?: string | null
          shirt_color?: string | null
          shirt_size?: string | null
          status?: string
          token?: string
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          address_line1?: string | null
          address_line2?: string | null
          admin_notes?: string | null
          campaign?: string
          carrier?: string | null
          city?: string | null
          claimed_at?: string | null
          country?: string | null
          created_at?: string
          custom_name?: string | null
          delivered_at?: string | null
          display_name?: string
          first_name?: string
          full_name?: string | null
          id?: string
          invitation_email_id?: string | null
          invitation_open_tracking?: boolean | null
          invite_sent_at?: string | null
          phone?: string | null
          postal_code?: string | null
          recipient_email?: string
          region?: string | null
          shipped_at?: string | null
          shirt_color?: string | null
          shirt_size?: string | null
          status?: string
          token?: string
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_claims_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      gorgias_ticket_map: {
        Row: {
          account_id: string
          created_at: string
          gorgias_customer_id: number | null
          gorgias_ticket_id: number
          id: string
          phone_e164: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          gorgias_customer_id?: number | null
          gorgias_ticket_id: number
          id?: string
          phone_e164: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          gorgias_customer_id?: number | null
          gorgias_ticket_id?: number
          id?: string
          phone_e164?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gorgias_ticket_map_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      growth_alerts: {
        Row: {
          created_at: string
          direction: string
          enabled: boolean
          id: string
          last_triggered_at: string | null
          metric: string
          name: string
          note: string | null
          threshold_pct: number
          updated_at: string
          window_days: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          enabled?: boolean
          id?: string
          last_triggered_at?: string | null
          metric: string
          name: string
          note?: string | null
          threshold_pct?: number
          updated_at?: string
          window_days?: number
        }
        Update: {
          created_at?: string
          direction?: string
          enabled?: boolean
          id?: string
          last_triggered_at?: string | null
          metric?: string
          name?: string
          note?: string | null
          threshold_pct?: number
          updated_at?: string
          window_days?: number
        }
        Relationships: []
      }
      growth_config: {
        Row: {
          activation_events: string[]
          id: boolean
          min_sample: number
          north_star_events: string[]
          notes: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activation_events?: string[]
          id?: boolean
          min_sample?: number
          north_star_events?: string[]
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activation_events?: string[]
          id?: boolean
          min_sample?: number
          north_star_events?: string[]
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      growth_events: {
        Row: {
          account_id: string | null
          campaign: string | null
          country: string | null
          created_at: string
          cta_name: string | null
          cta_placement: string | null
          entity_slug: string | null
          entity_type: string | null
          event: string
          experiment: string | null
          id: string
          medium: string | null
          page_type: string | null
          path: string | null
          props: NonNullable<Json>
          referrer_host: string | null
          session_id: string | null
          source: string | null
          variant: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          campaign?: string | null
          country?: string | null
          created_at?: string
          cta_name?: string | null
          cta_placement?: string | null
          entity_slug?: string | null
          entity_type?: string | null
          event: string
          experiment?: string | null
          id?: string
          medium?: string | null
          page_type?: string | null
          path?: string | null
          props?: NonNullable<Json>
          referrer_host?: string | null
          session_id?: string | null
          source?: string | null
          variant?: string | null
        }
        Update: {
          account_id?: string | null
          campaign?: string | null
          country?: string | null
          created_at?: string
          cta_name?: string | null
          cta_placement?: string | null
          entity_slug?: string | null
          entity_type?: string | null
          event?: string
          experiment?: string | null
          id?: string
          medium?: string | null
          page_type?: string | null
          path?: string | null
          props?: NonNullable<Json>
          referrer_host?: string | null
          session_id?: string | null
          source?: string | null
          variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "growth_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      growth_experiments: {
        Row: {
          area: string
          created_at: string
          end_date: string | null
          hypothesis: string | null
          id: string
          min_sample: number
          name: string
          notes: string | null
          primary_metric: string | null
          result_summary: string | null
          start_date: string | null
          status: string
          target_page: string | null
          updated_at: string
          variant_a: string | null
          variant_b: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string
          created_at?: string
          end_date?: string | null
          hypothesis?: string | null
          id?: string
          min_sample?: number
          name: string
          notes?: string | null
          primary_metric?: string | null
          result_summary?: string | null
          start_date?: string | null
          status?: string
          target_page?: string | null
          updated_at?: string
          variant_a?: string | null
          variant_b?: string | null
        }
        Update: {
          area?: string
          created_at?: string
          end_date?: string | null
          hypothesis?: string | null
          id?: string
          min_sample?: number
          name?: string
          notes?: string | null
          primary_metric?: string | null
          result_summary?: string | null
          start_date?: string | null
          status?: string
          target_page?: string | null
          updated_at?: string
          variant_a?: string | null
          variant_b?: string | null
        }
        Relationships: []
      }
      growth_sessions: {
        Row: {
          account_id: string | null
          campaign: string | null
          country: string | null
          cta_clicks: number
          engaged: boolean
          first_path: string | null
          first_seen: string
          last_path: string | null
          last_seen: string
          medium: string | null
          page_views: number
          product_views: number
          referrer_host: string | null
          session_id: string
          signup_completed: boolean
          signup_started: boolean
          source: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          campaign?: string | null
          country?: string | null
          cta_clicks?: number
          engaged?: boolean
          first_path?: string | null
          first_seen?: string
          last_path?: string | null
          last_seen?: string
          medium?: string | null
          page_views?: number
          product_views?: number
          referrer_host?: string | null
          session_id: string
          signup_completed?: boolean
          signup_started?: boolean
          source?: string | null
        }
        Update: {
          account_id?: string | null
          campaign?: string | null
          country?: string | null
          cta_clicks?: number
          engaged?: boolean
          first_path?: string | null
          first_seen?: string
          last_path?: string | null
          last_seen?: string
          medium?: string | null
          page_views?: number
          product_views?: number
          referrer_host?: string | null
          session_id?: string
          signup_completed?: boolean
          signup_started?: boolean
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "growth_sessions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_hidden: {
        Row: {
          account_id: string
          hidden_at: string
          id: string
          message_id: string | null
          phone_e164: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          hidden_at?: string
          id?: string
          message_id?: string | null
          phone_e164?: string | null
        }
        Update: {
          account_id?: string
          hidden_at?: string
          id?: string
          message_id?: string | null
          phone_e164?: string | null
        }
        Relationships: []
      }
      integration_logs: {
        Row: {
          action: string | null
          app_id: string | null
          connection_id: string | null
          created_at: string
          error_message: string | null
          event_type: string | null
          id: string
          request_data: Json | null
          response_data: Json | null
          status: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          app_id?: string | null
          connection_id?: string | null
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          id?: string
          request_data?: Json | null
          response_data?: Json | null
          status?: string
          workspace_id?: string | null
        }
        Update: {
          action?: string | null
          app_id?: string | null
          connection_id?: string | null
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          id?: string
          request_data?: Json | null
          response_data?: Json | null
          status?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integration_logs_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_logs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "app_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_job_secrets: {
        Row: {
          created_at: string
          name: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          value: string
        }
        Update: {
          created_at?: string
          name?: string
          value?: string
        }
        Relationships: []
      }
      intl_numbers: {
        Row: {
          account_id: string
          billing_status: string
          carrier_monthly_usd: number | null
          carrier_setup_usd: number | null
          charged_at: string | null
          country_code: string
          created_at: string
          created_by: string | null
          failure_reason: string | null
          id: string
          inbound_ready: boolean
          last_renewal_error: string | null
          monthly_fee_usd: number
          number_key: string | null
          overdue_notice_stage: number
          past_due_since: string | null
          phone_number: string | null
          released_at: string | null
          renews_at: string | null
          setup_fee_usd: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          billing_status?: string
          carrier_monthly_usd?: number | null
          carrier_setup_usd?: number | null
          charged_at?: string | null
          country_code: string
          created_at?: string
          created_by?: string | null
          failure_reason?: string | null
          id?: string
          inbound_ready?: boolean
          last_renewal_error?: string | null
          monthly_fee_usd?: number
          number_key?: string | null
          overdue_notice_stage?: number
          past_due_since?: string | null
          phone_number?: string | null
          released_at?: string | null
          renews_at?: string | null
          setup_fee_usd?: number
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          billing_status?: string
          carrier_monthly_usd?: number | null
          carrier_setup_usd?: number | null
          charged_at?: string | null
          country_code?: string
          created_at?: string
          created_by?: string | null
          failure_reason?: string | null
          id?: string
          inbound_ready?: boolean
          last_renewal_error?: string | null
          monthly_fee_usd?: number
          number_key?: string | null
          overdue_notice_stage?: number
          past_due_since?: string | null
          phone_number?: string | null
          released_at?: string | null
          renews_at?: string | null
          setup_fee_usd?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intl_numbers_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_pages: {
        Row: {
          accent: string
          account_id: string
          blocks: Json | null
          body: string
          builder_theme: Json | null
          consent_text: string | null
          created_at: string
          cta_label: string
          design: NonNullable<Json>
          headline: string
          id: string
          image_url: string | null
          last_published_at: string | null
          list_id: string | null
          logo_url: string | null
          name: string
          og_image_url: string | null
          published: boolean
          published_at: string | null
          published_blocks: Json | null
          published_theme: Json | null
          published_version: number | null
          sections: NonNullable<Json>
          seo_description: string | null
          seo_indexable: boolean
          seo_title: string | null
          slug: string
          source_template: string | null
          source_template_version: string | null
          subheadline: string
          submissions: number
          success_message: string
          theme: string
          updated_at: string
          views: number
        }
        ComputedFields: never
        Insert: {
          accent?: string
          account_id: string
          blocks?: Json | null
          body?: string
          builder_theme?: Json | null
          consent_text?: string | null
          created_at?: string
          cta_label?: string
          design?: NonNullable<Json>
          headline?: string
          id?: string
          image_url?: string | null
          last_published_at?: string | null
          list_id?: string | null
          logo_url?: string | null
          name: string
          og_image_url?: string | null
          published?: boolean
          published_at?: string | null
          published_blocks?: Json | null
          published_theme?: Json | null
          published_version?: number | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_indexable?: boolean
          seo_title?: string | null
          slug: string
          source_template?: string | null
          source_template_version?: string | null
          subheadline?: string
          submissions?: number
          success_message?: string
          theme?: string
          updated_at?: string
          views?: number
        }
        Update: {
          accent?: string
          account_id?: string
          blocks?: Json | null
          body?: string
          builder_theme?: Json | null
          consent_text?: string | null
          created_at?: string
          cta_label?: string
          design?: NonNullable<Json>
          headline?: string
          id?: string
          image_url?: string | null
          last_published_at?: string | null
          list_id?: string | null
          logo_url?: string | null
          name?: string
          og_image_url?: string | null
          published?: boolean
          published_at?: string | null
          published_blocks?: Json | null
          published_theme?: Json | null
          published_version?: number | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_indexable?: boolean
          seo_title?: string | null
          slug?: string
          source_template?: string | null
          source_template_version?: string | null
          subheadline?: string
          submissions?: number
          success_message?: string
          theme?: string
          updated_at?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "landing_pages_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lifecycle_announcements: {
        Row: {
          body: string
          channels: string[]
          created_at: string
          cta_label: string | null
          cta_path: string | null
          expires_at: string | null
          id: string
          kind: string
          published_at: string | null
          target_plans: string[] | null
          target_stages: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channels?: string[]
          created_at?: string
          cta_label?: string | null
          cta_path?: string | null
          expires_at?: string | null
          id?: string
          kind?: string
          published_at?: string | null
          target_plans?: string[] | null
          target_stages?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          channels?: string[]
          created_at?: string
          cta_label?: string | null
          cta_path?: string | null
          expires_at?: string | null
          id?: string
          kind?: string
          published_at?: string | null
          target_plans?: string[] | null
          target_stages?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lifecycle_messages: {
        Row: {
          account_id: string
          body: string | null
          category: string
          channel: string
          clicked_at: string | null
          cta_label: string | null
          cta_path: string | null
          dismissed_at: string | null
          id: string
          seen_at: string | null
          sent_at: string
          template_key: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          body?: string | null
          category?: string
          channel?: string
          clicked_at?: string | null
          cta_label?: string | null
          cta_path?: string | null
          dismissed_at?: string | null
          id?: string
          seen_at?: string | null
          sent_at?: string
          template_key: string
          title?: string | null
        }
        Update: {
          account_id?: string
          body?: string | null
          category?: string
          channel?: string
          clicked_at?: string | null
          cta_label?: string | null
          cta_path?: string | null
          dismissed_at?: string | null
          id?: string
          seen_at?: string | null
          sent_at?: string
          template_key?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lifecycle_messages_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      lifecycle_promotions: {
        Row: {
          body: string
          channels: string[]
          created_at: string
          credit_below: number | null
          cta_label: string | null
          cta_path: string | null
          enabled: boolean
          frequency_days: number
          id: string
          last_run_at: string | null
          min_account_age_days: number | null
          name: string
          target_stages: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channels?: string[]
          created_at?: string
          credit_below?: number | null
          cta_label?: string | null
          cta_path?: string | null
          enabled?: boolean
          frequency_days?: number
          id?: string
          last_run_at?: string | null
          min_account_age_days?: number | null
          name: string
          target_stages?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          channels?: string[]
          created_at?: string
          credit_below?: number | null
          cta_label?: string | null
          cta_path?: string | null
          enabled?: boolean
          frequency_days?: number
          id?: string
          last_run_at?: string | null
          min_account_age_days?: number | null
          name?: string
          target_stages?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lifecycle_templates: {
        Row: {
          body: string
          category: string
          channels: string[]
          created_at: string
          cta_label: string | null
          cta_path: string | null
          delay_minutes: number
          enabled: boolean
          key: string
          name: string
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          channels?: string[]
          created_at?: string
          cta_label?: string | null
          cta_path?: string | null
          delay_minutes?: number
          enabled?: boolean
          key: string
          name: string
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          channels?: string[]
          created_at?: string
          cta_label?: string | null
          cta_path?: string | null
          delay_minutes?: number
          enabled?: boolean
          key?: string
          name?: string
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      link_clicks: {
        Row: {
          account_id: string
          campaign_id: string | null
          clicks: number
          created_at: string
          first_click_at: string | null
          last_click_at: string | null
          message_id: string | null
          short_code: string
          url: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          campaign_id?: string | null
          clicks?: number
          created_at?: string
          first_click_at?: string | null
          last_click_at?: string | null
          message_id?: string | null
          short_code: string
          url: string
        }
        Update: {
          account_id?: string
          campaign_id?: string | null
          clicks?: number
          created_at?: string
          first_click_at?: string | null
          last_click_at?: string | null
          message_id?: string | null
          short_code?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "link_clicks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "link_clicks_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_listings: {
        Row: {
          buyer_account_id: string | null
          buyer_price_amount: number | null
          created_at: string
          id: string
          phone_number: string | null
          seller_account_id: string
          seller_payout_amount: number | null
          sender_asset_id: string | null
          sold_at: string | null
          status: string
          tollfree_attempt_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_account_id?: string | null
          buyer_price_amount?: number | null
          created_at?: string
          id?: string
          phone_number?: string | null
          seller_account_id: string
          seller_payout_amount?: number | null
          sender_asset_id?: string | null
          sold_at?: string | null
          status?: string
          tollfree_attempt_id?: string | null
          updated_at?: string
        }
        Update: {
          buyer_account_id?: string | null
          buyer_price_amount?: number | null
          created_at?: string
          id?: string
          phone_number?: string | null
          seller_account_id?: string
          seller_payout_amount?: number | null
          sender_asset_id?: string | null
          sold_at?: string | null
          status?: string
          tollfree_attempt_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listings_buyer_account_id_fkey"
            columns: ["buyer_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_seller_account_id_fkey"
            columns: ["seller_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_sender_asset_id_fkey"
            columns: ["sender_asset_id"]
            isOneToOne: false
            referencedRelation: "sender_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_tollfree_attempt_id_fkey"
            columns: ["tollfree_attempt_id"]
            isOneToOne: false
            referencedRelation: "tollfree_verification_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          account_id: string
          alt_text: string
          blog_asset: boolean
          content_type: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          name: string
          size: number
          storage_path: string
          url: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          alt_text?: string
          blog_asset?: boolean
          content_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name: string
          size?: number
          storage_path: string
          url: string
        }
        Update: {
          account_id?: string
          alt_text?: string
          blog_asset?: boolean
          content_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name?: string
          size?: number
          storage_path?: string
          url?: string
        }
        Relationships: []
      }
      message_send_attempts: {
        Row: {
          account_id: string
          attempt_number: number
          authorization_source: string
          authorized_by: string | null
          campaign_id: string
          created_at: string
          error_code: string | null
          estimated_carrier_cost: number
          failure_reason: string | null
          finalized_at: string | null
          id: string
          message_id: string
          provider_message_id: string | null
          provider_status: string
          reason: string | null
          reserved_at: string
          sent_at: string | null
          tenant_charge: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempt_number: number
          authorization_source?: string
          authorized_by?: string | null
          campaign_id: string
          created_at?: string
          error_code?: string | null
          estimated_carrier_cost?: number
          failure_reason?: string | null
          finalized_at?: string | null
          id?: string
          message_id: string
          provider_message_id?: string | null
          provider_status?: string
          reason?: string | null
          reserved_at?: string
          sent_at?: string | null
          tenant_charge?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          attempt_number?: number
          authorization_source?: string
          authorized_by?: string | null
          campaign_id?: string
          created_at?: string
          error_code?: string | null
          estimated_carrier_cost?: number
          failure_reason?: string | null
          finalized_at?: string | null
          id?: string
          message_id?: string
          provider_message_id?: string | null
          provider_status?: string
          reason?: string | null
          reserved_at?: string
          sent_at?: string | null
          tenant_charge?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_send_attempts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_send_attempts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_send_attempts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attempt_number: number
          campaign_id: string
          carrier_price: number | null
          carrier_price_checked_at: string | null
          charged_amount: number | null
          charged_at: string | null
          cost: number | null
          country_code: string | null
          created_at: string
          delivered_at: string | null
          dispatch_started_at: string | null
          error_code: string | null
          failure_reason: string | null
          force_sms: boolean
          id: string
          is_mms: boolean
          phone_e164: string
          profile_id: string | null
          provider_message_id: string | null
          refunded_at: string | null
          rendered_body: string
          retry_authorization_source: string | null
          retry_authorized_at: string | null
          retry_authorized_by: string | null
          retry_count: number
          segments_count: number | null
          sender_kind: string | null
          sender_used: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt_number?: number
          campaign_id: string
          carrier_price?: number | null
          carrier_price_checked_at?: string | null
          charged_amount?: number | null
          charged_at?: string | null
          cost?: number | null
          country_code?: string | null
          created_at?: string
          delivered_at?: string | null
          dispatch_started_at?: string | null
          error_code?: string | null
          failure_reason?: string | null
          force_sms?: boolean
          id?: string
          is_mms?: boolean
          phone_e164: string
          profile_id?: string | null
          provider_message_id?: string | null
          refunded_at?: string | null
          rendered_body: string
          retry_authorization_source?: string | null
          retry_authorized_at?: string | null
          retry_authorized_by?: string | null
          retry_count?: number
          segments_count?: number | null
          sender_kind?: string | null
          sender_used?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempt_number?: number
          campaign_id?: string
          carrier_price?: number | null
          carrier_price_checked_at?: string | null
          charged_amount?: number | null
          charged_at?: string | null
          cost?: number | null
          country_code?: string | null
          created_at?: string
          delivered_at?: string | null
          dispatch_started_at?: string | null
          error_code?: string | null
          failure_reason?: string | null
          force_sms?: boolean
          id?: string
          is_mms?: boolean
          phone_e164?: string
          profile_id?: string | null
          provider_message_id?: string | null
          refunded_at?: string | null
          rendered_body?: string
          retry_authorization_source?: string | null
          retry_authorized_at?: string | null
          retry_authorized_by?: string | null
          retry_count?: number
          segments_count?: number | null
          sender_kind?: string | null
          sender_used?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      number_requests: {
        Row: {
          account_id: string
          admin_notes: string | null
          area_code: string | null
          assigned_phone_number: string | null
          business_name: string
          business_website: string | null
          charged_at: string | null
          country: Database["public"]["Enums"]["number_request_country"]
          created_at: string
          expected_monthly_volume: number
          id: string
          number_type: Database["public"]["Enums"]["number_request_type"]
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          sample_message: string
          status: Database["public"]["Enums"]["number_request_status"]
          updated_at: string
          use_case: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_notes?: string | null
          area_code?: string | null
          assigned_phone_number?: string | null
          business_name: string
          business_website?: string | null
          charged_at?: string | null
          country: Database["public"]["Enums"]["number_request_country"]
          created_at?: string
          expected_monthly_volume?: number
          id?: string
          number_type?: Database["public"]["Enums"]["number_request_type"]
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sample_message: string
          status?: Database["public"]["Enums"]["number_request_status"]
          updated_at?: string
          use_case: string
        }
        Update: {
          account_id?: string
          admin_notes?: string | null
          area_code?: string | null
          assigned_phone_number?: string | null
          business_name?: string
          business_website?: string | null
          charged_at?: string | null
          country?: Database["public"]["Enums"]["number_request_country"]
          created_at?: string
          expected_monthly_volume?: number
          id?: string
          number_type?: Database["public"]["Enums"]["number_request_type"]
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sample_message?: string
          status?: Database["public"]["Enums"]["number_request_status"]
          updated_at?: string
          use_case?: string
        }
        Relationships: [
          {
            foreignKeyName: "number_requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      numbers: {
        Row: {
          account_id: string
          country_code: string | null
          created_at: string
          id: string
          number_type: string | null
          phone_number: string
          purchased_at: string
          status: string
          telnyx_messaging_profile_id: string | null
          telnyx_number_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          country_code?: string | null
          created_at?: string
          id?: string
          number_type?: string | null
          phone_number: string
          purchased_at?: string
          status?: string
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          country_code?: string | null
          created_at?: string
          id?: string
          number_type?: string | null
          phone_number?: string
          purchased_at?: string
          status?: string
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "numbers_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          account_id: string
          admin_note: string | null
          amount: number
          created_at: string
          credits: number
          currency: string
          customer_note: string | null
          id: string
          metadata: NonNullable<Json>
          pack_id: string | null
          paid_at: string | null
          proof_url: string | null
          provider: string
          provider_reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_note?: string | null
          amount: number
          created_at?: string
          credits: number
          currency: string
          customer_note?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pack_id?: string | null
          paid_at?: string | null
          proof_url?: string | null
          provider: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          admin_note?: string | null
          amount?: number
          created_at?: string
          credits?: number
          currency?: string
          customer_note?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pack_id?: string | null
          paid_at?: string | null
          proof_url?: string | null
          provider?: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "credit_packs"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_line_types: {
        Row: {
          carrier_name: string | null
          checked_at: string
          line_type: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          carrier_name?: string | null
          checked_at?: string
          line_type: string
          phone_e164: string
        }
        Update: {
          carrier_name?: string | null
          checked_at?: string
          line_type?: string
          phone_e164?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      pricing_sync_log: {
        Row: {
          cost_price: number | null
          country_code: string
          id: string
          message: string | null
          number_type_used: string | null
          sell_price: number | null
          status: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number | null
          country_code: string
          id?: string
          message?: string | null
          number_type_used?: string | null
          sell_price?: number | null
          status?: string
          synced_at?: string
        }
        Update: {
          cost_price?: number | null
          country_code?: string
          id?: string
          message?: string | null
          number_type_used?: string | null
          sell_price?: number | null
          status?: string
          synced_at?: string
        }
        Relationships: []
      }
      profile_list_members: {
        Row: {
          account_id: string
          added_at: string
          list_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          added_at?: string
          list_id: string
          profile_id: string
        }
        Update: {
          account_id?: string
          added_at?: string
          list_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_list_members_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_list_members_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_list_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_id: string
          country_code: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          line_type: string | null
          line_type_checked_at: string | null
          phone_e164: string | null
          timezone: string | null
          two_way_opt_in: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          country_code?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          line_type?: string | null
          line_type_checked_at?: string | null
          phone_e164?: string | null
          timezone?: string | null
          two_way_opt_in?: boolean
          updated_at?: string
        }
        Update: {
          account_id?: string
          country_code?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          line_type?: string | null
          line_type_checked_at?: string | null
          phone_e164?: string | null
          timezone?: string | null
          two_way_opt_in?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      receptionist_appointments: {
        Row: {
          account_id: string
          calendar_id: string
          call_id: string | null
          created_at: string
          email: string | null
          ends_at: string
          error: string | null
          event_id: string | null
          id: string
          idempotency_key: string
          name: string
          phone_e164: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          calendar_id: string
          call_id?: string | null
          created_at?: string
          email?: string | null
          ends_at: string
          error?: string | null
          event_id?: string | null
          id?: string
          idempotency_key: string
          name: string
          phone_e164: string
          starts_at: string
          status?: string
        }
        Update: {
          account_id?: string
          calendar_id?: string
          call_id?: string | null
          created_at?: string
          email?: string | null
          ends_at?: string
          error?: string | null
          event_id?: string | null
          id?: string
          idempotency_key?: string
          name?: string
          phone_e164?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_appointments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receptionist_appointments_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "receptionist_calls"
            referencedColumns: ["id"]
          },
        ]
      }
      receptionist_assistants: {
        Row: {
          account_id: string
          archived_at: string | null
          carrier_assistant_id: string | null
          configuration: NonNullable<Json>
          created_at: string
          id: string
          name: string
          sync_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          archived_at?: string | null
          carrier_assistant_id?: string | null
          configuration?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
          sync_status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          archived_at?: string | null
          carrier_assistant_id?: string | null
          configuration?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
          sync_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_assistants_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      receptionist_calls: {
        Row: {
          account_id: string
          answered_at: string | null
          call_control_id: string
          call_session_id: string | null
          cost_amount: number | null
          cost_status: string
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          from_number: string
          id: string
          started_at: string
          status: string
          summary: string | null
          to_number: string
          transcript: Json | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          answered_at?: string | null
          call_control_id: string
          call_session_id?: string | null
          cost_amount?: number | null
          cost_status?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number: string
          id?: string
          started_at?: string
          status?: string
          summary?: string | null
          to_number: string
          transcript?: Json | null
        }
        Update: {
          account_id?: string
          answered_at?: string | null
          call_control_id?: string
          call_session_id?: string | null
          cost_amount?: number | null
          cost_status?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number?: string
          id?: string
          started_at?: string
          status?: string
          summary?: string | null
          to_number?: string
          transcript?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_calls_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      receptionist_events: {
        Row: {
          attempts: number
          call_control_id: string | null
          created_at: string
          error: string | null
          event_id: string
          event_type: string
          payload: NonNullable<Json>
          processed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          call_control_id?: string | null
          created_at?: string
          error?: string | null
          event_id: string
          event_type: string
          payload: NonNullable<Json>
          processed_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          call_control_id?: string | null
          created_at?: string
          error?: string | null
          event_id?: string
          event_type?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      receptionist_jobs: {
        Row: {
          account_id: string
          attempts: number
          created_at: string
          error: string | null
          id: string
          kind: string
          lead_id: string
          outcome: Json | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          kind: string
          lead_id: string
          outcome?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          lead_id?: string
          outcome?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_jobs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receptionist_jobs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "receptionist_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      receptionist_leads: {
        Row: {
          account_id: string
          call_id: string
          consent_evidence: string | null
          created_at: string
          email: string | null
          id: string
          name: string | null
          phone_e164: string
          raw_payload: NonNullable<Json>
          request: string
          sms_consent: boolean
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          call_id: string
          consent_evidence?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          phone_e164: string
          raw_payload: NonNullable<Json>
          request: string
          sms_consent?: boolean
          status?: string
        }
        Update: {
          account_id?: string
          call_id?: string
          consent_evidence?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          phone_e164?: string
          raw_payload?: NonNullable<Json>
          request?: string
          sms_consent?: boolean
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_leads_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receptionist_leads_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: true
            referencedRelation: "receptionist_calls"
            referencedColumns: ["id"]
          },
        ]
      }
      receptionist_platform_settings: {
        Row: {
          configuration: NonNullable<Json>
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          configuration?: NonNullable<Json>
          id?: boolean
          updated_at?: string
        }
        Update: {
          configuration?: NonNullable<Json>
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      receptionist_settings: {
        Row: {
          account_id: string
          assistant_id: string | null
          configuration: NonNullable<Json>
          enabled: boolean
          number_billing_status: string
          number_charged_at: string | null
          number_country: string | null
          number_last_renewal_error: string | null
          number_order_id: string | null
          number_renews_at: string | null
          number_type: string | null
          provision_status: string
          regulatory_notes: string | null
          requirement_group_id: string | null
          selected_assistant_id: string | null
          test_verified_at: string | null
          updated_at: string
          voice_application_id: string | null
          voice_number: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          assistant_id?: string | null
          configuration?: NonNullable<Json>
          enabled?: boolean
          number_billing_status?: string
          number_charged_at?: string | null
          number_country?: string | null
          number_last_renewal_error?: string | null
          number_order_id?: string | null
          number_renews_at?: string | null
          number_type?: string | null
          provision_status?: string
          regulatory_notes?: string | null
          requirement_group_id?: string | null
          selected_assistant_id?: string | null
          test_verified_at?: string | null
          updated_at?: string
          voice_application_id?: string | null
          voice_number?: string | null
        }
        Update: {
          account_id?: string
          assistant_id?: string | null
          configuration?: NonNullable<Json>
          enabled?: boolean
          number_billing_status?: string
          number_charged_at?: string | null
          number_country?: string | null
          number_last_renewal_error?: string | null
          number_order_id?: string | null
          number_renews_at?: string | null
          number_type?: string | null
          provision_status?: string
          regulatory_notes?: string | null
          requirement_group_id?: string | null
          selected_assistant_id?: string | null
          test_verified_at?: string | null
          updated_at?: string
          voice_application_id?: string | null
          voice_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receptionist_settings_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receptionist_settings_selected_assistant_id_fkey"
            columns: ["selected_assistant_id"]
            isOneToOne: false
            referencedRelation: "receptionist_assistants"
            referencedColumns: ["id"]
          },
        ]
      }
      review_queue: {
        Row: {
          account_id: string
          auto_approve_at: string
          blocked_reasons: NonNullable<Json>
          campaign_id: string | null
          created_at: string
          id: string
          kind: string
          media_url: string | null
          message_text: string
          requested_by: string | null
          resolved_at: string | null
          reviewer_id: string | null
          reviewer_note: string | null
          risk_score: number
          status: string
          tenant_note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auto_approve_at?: string
          blocked_reasons?: NonNullable<Json>
          campaign_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          media_url?: string | null
          message_text: string
          requested_by?: string | null
          resolved_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          risk_score: number
          status?: string
          tenant_note?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          auto_approve_at?: string
          blocked_reasons?: NonNullable<Json>
          campaign_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          media_url?: string | null
          message_text?: string
          requested_by?: string | null
          resolved_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          risk_score?: number
          status?: string
          tenant_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_queue_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      segments: {
        Row: {
          account_id: string
          created_at: string
          id: string
          name: string
          query: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          name: string
          query?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          name?: string
          query?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      seller_ledger: {
        Row: {
          account_id: string
          amount: number
          balance_after: number
          created_at: string
          description: string | null
          id: string
          listing_id: string | null
          type: string
          withdrawal_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          balance_after: number
          created_at?: string
          description?: string | null
          id?: string
          listing_id?: string | null
          type: string
          withdrawal_id?: string | null
        }
        Update: {
          account_id?: string
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          id?: string
          listing_id?: string | null
          type?: string
          withdrawal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_ledger_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_ledger_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_payout_accounts: {
        Row: {
          account_id: string
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          created_at: string
          id: string
          resolved_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          created_at?: string
          id?: string
          resolved_at?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          account_name?: string
          account_number?: string
          bank_code?: string
          bank_name?: string
          created_at?: string
          id?: string
          resolved_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_payout_accounts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      sender_assets: {
        Row: {
          account_id: string
          country_code: string
          created_at: string
          friendly_rejection_reason: string | null
          id: string
          in_review_at: string | null
          is_shared: boolean
          last_synced_at: string | null
          phone_number: string | null
          rejected_at: string | null
          rejection_reason: string | null
          sender_kind: string
          submitted_at: string | null
          telnyx_messaging_profile_id: string | null
          telnyx_phone_number_id: string | null
          telnyx_verification_id: string | null
          updated_at: string
          verification_payload: Json | null
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          country_code: string
          created_at?: string
          friendly_rejection_reason?: string | null
          id?: string
          in_review_at?: string | null
          is_shared?: boolean
          last_synced_at?: string | null
          phone_number?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sender_kind: string
          submitted_at?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_phone_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
          verification_payload?: Json | null
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          account_id?: string
          country_code?: string
          created_at?: string
          friendly_rejection_reason?: string | null
          id?: string
          in_review_at?: string | null
          is_shared?: boolean
          last_synced_at?: string | null
          phone_number?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sender_kind?: string
          submitted_at?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_phone_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
          verification_payload?: Json | null
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sender_assets_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_tollfree_pool: {
        Row: {
          country_code: string
          created_at: string
          created_by: string | null
          notes: string | null
          phone_number: string
          telnyx_messaging_profile_id: string
          telnyx_phone_number_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string
          created_at?: string
          created_by?: string | null
          notes?: string | null
          phone_number: string
          telnyx_messaging_profile_id: string
          telnyx_phone_number_id?: string | null
          updated_at?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          created_by?: string | null
          notes?: string | null
          phone_number?: string
          telnyx_messaging_profile_id?: string
          telnyx_phone_number_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      signup_forms: {
        Row: {
          accent: string
          account_id: string
          blocks: Json | null
          builder_theme: Json | null
          collect_name: boolean
          consent_text: string
          created_at: string
          cta_label: string
          description: string
          design: NonNullable<Json>
          headline: string
          id: string
          image_url: string | null
          last_published_at: string | null
          list_id: string | null
          logo_url: string | null
          name: string
          og_image_url: string | null
          published: boolean
          published_at: string | null
          published_blocks: Json | null
          published_theme: Json | null
          published_version: number | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          source_template: string | null
          source_template_version: string | null
          submissions: number
          success_message: string
          theme: string
          updated_at: string
          views: number
        }
        ComputedFields: never
        Insert: {
          accent?: string
          account_id: string
          blocks?: Json | null
          builder_theme?: Json | null
          collect_name?: boolean
          consent_text?: string
          created_at?: string
          cta_label?: string
          description?: string
          design?: NonNullable<Json>
          headline?: string
          id?: string
          image_url?: string | null
          last_published_at?: string | null
          list_id?: string | null
          logo_url?: string | null
          name: string
          og_image_url?: string | null
          published?: boolean
          published_at?: string | null
          published_blocks?: Json | null
          published_theme?: Json | null
          published_version?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          source_template?: string | null
          source_template_version?: string | null
          submissions?: number
          success_message?: string
          theme?: string
          updated_at?: string
          views?: number
        }
        Update: {
          accent?: string
          account_id?: string
          blocks?: Json | null
          builder_theme?: Json | null
          collect_name?: boolean
          consent_text?: string
          created_at?: string
          cta_label?: string
          description?: string
          design?: NonNullable<Json>
          headline?: string
          id?: string
          image_url?: string | null
          last_published_at?: string | null
          list_id?: string | null
          logo_url?: string | null
          name?: string
          og_image_url?: string | null
          published?: boolean
          published_at?: string | null
          published_blocks?: Json | null
          published_theme?: Json | null
          published_version?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          source_template?: string | null
          source_template_version?: string | null
          submissions?: number
          success_message?: string
          theme?: string
          updated_at?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "signup_forms_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_flow_runs: {
        Row: {
          account_id: string
          created_at: string
          error: string | null
          flow_id: string
          id: string
          phone_e164: string
          run_at: string
          sent_at: string | null
          status: string
          step_id: string | null
          step_position: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          error?: string | null
          flow_id: string
          id?: string
          phone_e164: string
          run_at?: string
          sent_at?: string | null
          status?: string
          step_id?: string | null
          step_position?: number
        }
        Update: {
          account_id?: string
          created_at?: string
          error?: string | null
          flow_id?: string
          id?: string
          phone_e164?: string
          run_at?: string
          sent_at?: string | null
          status?: string
          step_id?: string | null
          step_position?: number
        }
        Relationships: [
          {
            foreignKeyName: "sms_flow_runs_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "sms_flows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_flow_runs_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sms_flow_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_flow_steps: {
        Row: {
          account_id: string
          body: string
          created_at: string
          delay_minutes: number
          flow_id: string
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          body: string
          created_at?: string
          delay_minutes?: number
          flow_id: string
          id?: string
          position?: number
        }
        Update: {
          account_id?: string
          body?: string
          created_at?: string
          delay_minutes?: number
          flow_id?: string
          id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "sms_flow_steps_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "sms_flows"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_flows: {
        Row: {
          account_id: string
          created_at: string
          id: string
          name: string
          status: string
          trigger_keyword: string | null
          trigger_list_id: string | null
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          name: string
          status?: string
          trigger_keyword?: string | null
          trigger_list_id?: string | null
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          name?: string
          status?: string
          trigger_keyword?: string | null
          trigger_list_id?: string | null
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_flows_trigger_list_id_fkey"
            columns: ["trigger_list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_invalid_destinations: {
        Row: {
          account_id: string
          created_at: string
          phone_e164: string
          reason: string
          source_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          phone_e164: string
          reason: string
          source_message_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          phone_e164?: string
          reason?: string
          source_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sms_invalid_destinations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_phone_history: {
        Row: {
          account_id: string
          last_message_id: string
          last_sent_at: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          last_message_id: string
          last_sent_at: string
          phone_e164: string
        }
        Update: {
          account_id?: string
          last_message_id?: string
          last_sent_at?: string
          phone_e164?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_phone_history_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_thread_messages: {
        Row: {
          account_id: string
          body: string
          created_at: string
          direction: string
          from_number: string | null
          id: string
          phone_e164: string
          provider_sid: string | null
          status: string | null
          to_number: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          body: string
          created_at?: string
          direction: string
          from_number?: string | null
          id?: string
          phone_e164: string
          provider_sid?: string | null
          status?: string | null
          to_number?: string | null
        }
        Update: {
          account_id?: string
          body?: string
          created_at?: string
          direction?: string
          from_number?: string | null
          id?: string
          phone_e164?: string
          provider_sid?: string | null
          status?: string | null
          to_number?: string | null
        }
        Relationships: []
      }
      subscribe_submissions: {
        Row: {
          account_id: string
          created_at: string
          first_name: string | null
          id: string
          ip_hash: string | null
          last_name: string | null
          phone_e164: string
          source_id: string
          source_type: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          first_name?: string | null
          id?: string
          ip_hash?: string | null
          last_name?: string | null
          phone_e164: string
          source_id: string
          source_type: string
        }
        Update: {
          account_id?: string
          created_at?: string
          first_name?: string | null
          id?: string
          ip_hash?: string | null
          last_name?: string | null
          phone_e164?: string
          source_id?: string
          source_type?: string
        }
        Relationships: []
      }
      support_cases: {
        Row: {
          account_id: string | null
          created_at: string
          created_by: string
          id: string
          messages: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          created_by: string
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_ticket_messages: {
        Row: {
          attachments: NonNullable<Json>
          author: string
          author_user_id: string | null
          body: string
          created_at: string
          id: string
          internal: boolean
          ticket_id: string
          via: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author: string
          author_user_id?: string | null
          body: string
          created_at?: string
          id?: string
          internal?: boolean
          ticket_id: string
          via?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author?: string
          author_user_id?: string | null
          body?: string
          created_at?: string
          id?: string
          internal?: boolean
          ticket_id?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          access_token: string
          account_id: string | null
          closed_at: string | null
          created_at: string
          feedback_at: string | null
          feedback_rating: number | null
          feedback_text: string | null
          id: string
          last_admin_reply_at: string | null
          last_customer_reply_at: string | null
          legacy_contact_id: string | null
          merged_into_ticket_id: string | null
          number: number
          previous_ticket_id: string | null
          reminder_sent_at: string | null
          requester_email: string
          requester_name: string | null
          resolved_at: string | null
          source: string
          status: string
          subject: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          account_id?: string | null
          closed_at?: string | null
          created_at?: string
          feedback_at?: string | null
          feedback_rating?: number | null
          feedback_text?: string | null
          id?: string
          last_admin_reply_at?: string | null
          last_customer_reply_at?: string | null
          legacy_contact_id?: string | null
          merged_into_ticket_id?: string | null
          number?: number
          previous_ticket_id?: string | null
          reminder_sent_at?: string | null
          requester_email: string
          requester_name?: string | null
          resolved_at?: string | null
          source?: string
          status?: string
          subject?: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          account_id?: string | null
          closed_at?: string | null
          created_at?: string
          feedback_at?: string | null
          feedback_rating?: number | null
          feedback_text?: string | null
          id?: string
          last_admin_reply_at?: string | null
          last_customer_reply_at?: string | null
          legacy_contact_id?: string | null
          merged_into_ticket_id?: string | null
          number?: number
          previous_ticket_id?: string | null
          reminder_sent_at?: string | null
          requester_email?: string
          requester_name?: string | null
          resolved_at?: string | null
          source?: string
          status?: string
          subject?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_merged_into_ticket_id_fkey"
            columns: ["merged_into_ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_previous_ticket_id_fkey"
            columns: ["previous_ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      suppressions: {
        Row: {
          account_id: string
          created_at: string
          id: string
          phone_e164: string
          reason: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          phone_e164: string
          reason?: string | null
          source?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          phone_e164?: string
          reason?: string | null
          source?: string | null
        }
        Relationships: []
      }
      telnyx_transactions_import: {
        Row: {
          amount: number
          batch_id: string
          category: string | null
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          id: string
          occurred_at: string
          raw: Json | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          batch_id: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          occurred_at: string
          raw?: Json | null
          reference?: string | null
        }
        Update: {
          amount?: number
          batch_id?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          occurred_at?: string
          raw?: Json | null
          reference?: string | null
        }
        Relationships: []
      }
      template_events: {
        Row: {
          account_id: string | null
          created_at: string
          event: string
          id: string
          referrer: string | null
          template_slug: string
          template_type: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          event: string
          id?: string
          referrer?: string | null
          template_slug: string
          template_type: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          event?: string
          id?: string
          referrer?: string | null
          template_slug?: string
          template_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_10dlc_registrations: {
        Row: {
          account_id: string
          approved_at: string | null
          brand_id: string | null
          campaign_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          rejection_reason: string | null
          status: string
          submitted_at: string | null
          telnyx_brand_id: string | null
          telnyx_campaign_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          approved_at?: string | null
          brand_id?: string | null
          campaign_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          telnyx_brand_id?: string | null
          telnyx_campaign_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          approved_at?: string | null
          brand_id?: string | null
          campaign_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          telnyx_brand_id?: string | null
          telnyx_campaign_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_10dlc_registrations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_comm_prefs: {
        Row: {
          account_id: string
          announcements: boolean
          created_at: string
          educational: boolean
          product_updates: boolean
          promotional: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          announcements?: boolean
          created_at?: string
          educational?: boolean
          product_updates?: boolean
          promotional?: boolean
          updated_at?: string
        }
        Update: {
          account_id?: string
          announcements?: boolean
          created_at?: string
          educational?: boolean
          product_updates?: boolean
          promotional?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_comm_prefs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_events: {
        Row: {
          account_id: string
          created_at: string
          event: string
          id: string
          metadata: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          event: string
          id?: string
          metadata?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          event?: string
          id?: string
          metadata?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_intl_subaccounts: {
        Row: {
          account_id: string
          auth_token_enc: string | null
          created_at: string
          last_error: string | null
          status: string
          subaccount_sid: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auth_token_enc?: string | null
          created_at?: string
          last_error?: string | null
          status?: string
          subaccount_sid?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          auth_token_enc?: string | null
          created_at?: string
          last_error?: string | null
          status?: string
          subaccount_sid?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tenant_lifecycle: {
        Row: {
          account_id: string
          celebrated_first_send_at: string | null
          checklist_dismissed_until: string | null
          created_at: string
          first_audience_at: string | null
          first_automation_at: string | null
          first_campaign_at: string | null
          first_campaign_sent_at: string | null
          first_contacts_at: string | null
          first_form_at: string | null
          first_landing_page_at: string | null
          first_login_at: string | null
          last_activity_at: string | null
          last_login_at: string | null
          onboarding_completed_at: string | null
          onboarding_state: string
          plan: string | null
          progress_pct: number
          stage: string
          updated_at: string
          welcome_seen_at: string | null
          workspace_completed_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          celebrated_first_send_at?: string | null
          checklist_dismissed_until?: string | null
          created_at?: string
          first_audience_at?: string | null
          first_automation_at?: string | null
          first_campaign_at?: string | null
          first_campaign_sent_at?: string | null
          first_contacts_at?: string | null
          first_form_at?: string | null
          first_landing_page_at?: string | null
          first_login_at?: string | null
          last_activity_at?: string | null
          last_login_at?: string | null
          onboarding_completed_at?: string | null
          onboarding_state?: string
          plan?: string | null
          progress_pct?: number
          stage?: string
          updated_at?: string
          welcome_seen_at?: string | null
          workspace_completed_at?: string | null
        }
        Update: {
          account_id?: string
          celebrated_first_send_at?: string | null
          checklist_dismissed_until?: string | null
          created_at?: string
          first_audience_at?: string | null
          first_automation_at?: string | null
          first_campaign_at?: string | null
          first_campaign_sent_at?: string | null
          first_contacts_at?: string | null
          first_form_at?: string | null
          first_landing_page_at?: string | null
          first_login_at?: string | null
          last_activity_at?: string | null
          last_login_at?: string | null
          onboarding_completed_at?: string | null
          onboarding_state?: string
          plan?: string | null
          progress_pct?: number
          stage?: string
          updated_at?: string
          welcome_seen_at?: string | null
          workspace_completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_lifecycle_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_sending_suspensions: {
        Row: {
          account_id: string
          id: string
          lifted_at: string | null
          lifted_by: string | null
          reason: string
          suspended_at: string
          suspended_by: string | null
          telnyx_error: string | null
          telnyx_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          id?: string
          lifted_at?: string | null
          lifted_by?: string | null
          reason: string
          suspended_at?: string
          suspended_by?: string | null
          telnyx_error?: string | null
          telnyx_profile_id?: string | null
        }
        Update: {
          account_id?: string
          id?: string
          lifted_at?: string | null
          lifted_by?: string | null
          reason?: string
          suspended_at?: string
          suspended_by?: string | null
          telnyx_error?: string | null
          telnyx_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_sending_suspensions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_tips: {
        Row: {
          account_id: string
          dismissed_at: string | null
          id: string
          seen_at: string
          tip_key: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          dismissed_at?: string | null
          id?: string
          seen_at?: string
          tip_key: string
        }
        Update: {
          account_id?: string
          dismissed_at?: string | null
          id?: string
          seen_at?: string
          tip_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_tips_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_twilio_lines: {
        Row: {
          account_id: string
          auth_token_enc: string | null
          billing_status: string
          charged_at: string | null
          created_at: string
          last_overdue_notice_at: string | null
          last_renewal_error: string | null
          monthly_fee_usd: number
          notified_status: string | null
          overdue_notice_stage: number
          past_due_since: string | null
          phone_number: string | null
          phone_sid: string | null
          removal_notified_at: string | null
          removed_for_nonpayment_at: string | null
          renews_at: string | null
          status: string
          status_detail: string | null
          subaccount_sid: string | null
          updated_at: string
          verification_sid: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auth_token_enc?: string | null
          billing_status?: string
          charged_at?: string | null
          created_at?: string
          last_overdue_notice_at?: string | null
          last_renewal_error?: string | null
          monthly_fee_usd?: number
          notified_status?: string | null
          overdue_notice_stage?: number
          past_due_since?: string | null
          phone_number?: string | null
          phone_sid?: string | null
          removal_notified_at?: string | null
          removed_for_nonpayment_at?: string | null
          renews_at?: string | null
          status?: string
          status_detail?: string | null
          subaccount_sid?: string | null
          updated_at?: string
          verification_sid?: string | null
        }
        Update: {
          account_id?: string
          auth_token_enc?: string | null
          billing_status?: string
          charged_at?: string | null
          created_at?: string
          last_overdue_notice_at?: string | null
          last_renewal_error?: string | null
          monthly_fee_usd?: number
          notified_status?: string | null
          overdue_notice_stage?: number
          past_due_since?: string | null
          phone_number?: string | null
          phone_sid?: string | null
          removal_notified_at?: string | null
          removed_for_nonpayment_at?: string | null
          renews_at?: string | null
          status?: string
          status_detail?: string | null
          subaccount_sid?: string | null
          updated_at?: string
          verification_sid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_twilio_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_uk_subaccounts: {
        Row: {
          account_id: string
          auth_token_enc: string | null
          created_at: string
          subaccount_sid: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auth_token_enc?: string | null
          created_at?: string
          subaccount_sid?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          auth_token_enc?: string | null
          created_at?: string
          subaccount_sid?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tollfree_verification_attempts: {
        Row: {
          account_id: string
          actor_user_id: string
          attempt_status: string
          created_at: string
          failure_reason: string | null
          friendly_failure_reason: string | null
          id: string
          phone_number: string | null
          provider_code: string | null
          provider_more_info: string | null
          provider_response: Json | null
          provider_status: number | null
          request_summary: Json | null
          sender_asset_id: string | null
          telnyx_messaging_profile_id: string | null
          telnyx_number_id: string | null
          telnyx_verification_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          actor_user_id: string
          attempt_status?: string
          created_at?: string
          failure_reason?: string | null
          friendly_failure_reason?: string | null
          id?: string
          phone_number?: string | null
          provider_code?: string | null
          provider_more_info?: string | null
          provider_response?: Json | null
          provider_status?: number | null
          request_summary?: Json | null
          sender_asset_id?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          actor_user_id?: string
          attempt_status?: string
          created_at?: string
          failure_reason?: string | null
          friendly_failure_reason?: string | null
          id?: string
          phone_number?: string | null
          provider_code?: string | null
          provider_more_info?: string | null
          provider_response?: Json | null
          provider_status?: number | null
          request_summary?: Json | null
          sender_asset_id?: string | null
          telnyx_messaging_profile_id?: string | null
          telnyx_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tos_acceptances: {
        Row: {
          accepted_at: string
          id: string
          ip_address: string | null
          tenant_account_id: string
          tos_version: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          ip_address?: string | null
          tenant_account_id: string
          tos_version: string
          user_agent?: string | null
        }
        Update: {
          accepted_at?: string
          id?: string
          ip_address?: string | null
          tenant_account_id?: string
          tos_version?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tos_acceptances_tenant_account_id_fkey"
            columns: ["tenant_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      twilio_balance_snapshots: {
        Row: {
          alerted: boolean
          balance: number
          checked_at: string
          created_at: string
          currency: string
          error_message: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alerted?: boolean
          balance: number
          checked_at?: string
          created_at?: string
          currency?: string
          error_message?: string | null
          id?: string
          status: string
        }
        Update: {
          alerted?: boolean
          balance?: number
          checked_at?: string
          created_at?: string
          currency?: string
          error_message?: string | null
          id?: string
          status?: string
        }
        Relationships: []
      }
      twilio_verified_inventory: {
        Row: {
          assigned_account_id: string | null
          assignment_state: string
          available: boolean
          created_at: string
          last_error: string | null
          lease_until: string | null
          owner_account_sid: string
          phone_number: string
          phone_sid: string
          synced_at: string
          verification_sid: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          assigned_account_id?: string | null
          assignment_state?: string
          available?: boolean
          created_at?: string
          last_error?: string | null
          lease_until?: string | null
          owner_account_sid: string
          phone_number: string
          phone_sid: string
          synced_at?: string
          verification_sid?: string | null
          verification_status?: string
        }
        Update: {
          assigned_account_id?: string | null
          assignment_state?: string
          available?: boolean
          created_at?: string
          last_error?: string | null
          lease_until?: string | null
          owner_account_sid?: string
          phone_number?: string
          phone_sid?: string
          synced_at?: string
          verification_sid?: string | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "twilio_verified_inventory_assigned_account_id_fkey"
            columns: ["assigned_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      twilio_webhook_events: {
        Row: {
          body_hash: string
          id: string
          received_at: string
          status: string | null
          verification_sid: string | null
        }
        ComputedFields: never
        Insert: {
          body_hash: string
          id?: string
          received_at?: string
          status?: string | null
          verification_sid?: string | null
        }
        Update: {
          body_hash?: string
          id?: string
          received_at?: string
          status?: string | null
          verification_sid?: string | null
        }
        Relationships: []
      }
      unroutable_numbers: {
        Row: {
          error_code: string
          first_seen_at: string
          hits: number
          last_seen_at: string
          phone_e164: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          error_code: string
          first_seen_at?: string
          hits?: number
          last_seen_at?: string
          phone_e164: string
          reason?: string | null
        }
        Update: {
          error_code?: string
          first_seen_at?: string
          hits?: number
          last_seen_at?: string
          phone_e164?: string
          reason?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verifier_bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          created_at: string
          id: string
          resolved_at: string
          updated_at: string
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          created_at?: string
          id?: string
          resolved_at?: string
          updated_at?: string
          verifier_id: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_code?: string
          bank_name?: string
          created_at?: string
          id?: string
          resolved_at?: string
          updated_at?: string
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_bank_accounts_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: true
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_device_signals: {
        Row: {
          created_at: string
          device_id: string
          fingerprint: string | null
          id: string
          ip: string | null
          last_seen_at: string
          user_agent: string | null
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          fingerprint?: string | null
          id?: string
          ip?: string | null
          last_seen_at?: string
          user_agent?: string | null
          verifier_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          fingerprint?: string | null
          id?: string
          ip?: string | null
          last_seen_at?: string
          user_agent?: string | null
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_device_signals_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_identity: {
        Row: {
          admin_note: string | null
          created_at: string
          id: string
          id_photo_path: string | null
          nin_hash: string
          nin_last4: string
          reviewed_at: string | null
          selfie_path: string
          status: string
          updated_at: string
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          id?: string
          id_photo_path?: string | null
          nin_hash: string
          nin_last4: string
          reviewed_at?: string | null
          selfie_path: string
          status?: string
          updated_at?: string
          verifier_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          id?: string
          id_photo_path?: string | null
          nin_hash?: string
          nin_last4?: string
          reviewed_at?: string | null
          selfie_path?: string
          status?: string
          updated_at?: string
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_identity_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: true
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_signup_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      verifier_tfns: {
        Row: {
          commission_ngn: number | null
          country: string
          created_at: string
          id: string
          in_review_at: string | null
          notes: string | null
          payout_ngn: number | null
          phone_number: string
          rejected_at: string | null
          rejection_reason: string | null
          sale_price_ngn: number | null
          sold_at: string | null
          sold_to_account_id: string | null
          status: Database["public"]["Enums"]["verifier_tfn_status"]
          submitted_at: string | null
          telnyx_number_id: string | null
          telnyx_verification_id: string | null
          updated_at: string
          verified_at: string | null
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          commission_ngn?: number | null
          country?: string
          created_at?: string
          id?: string
          in_review_at?: string | null
          notes?: string | null
          payout_ngn?: number | null
          phone_number: string
          rejected_at?: string | null
          rejection_reason?: string | null
          sale_price_ngn?: number | null
          sold_at?: string | null
          sold_to_account_id?: string | null
          status?: Database["public"]["Enums"]["verifier_tfn_status"]
          submitted_at?: string | null
          telnyx_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verifier_id: string
        }
        Update: {
          commission_ngn?: number | null
          country?: string
          created_at?: string
          id?: string
          in_review_at?: string | null
          notes?: string | null
          payout_ngn?: number | null
          phone_number?: string
          rejected_at?: string | null
          rejection_reason?: string | null
          sale_price_ngn?: number | null
          sold_at?: string | null
          sold_to_account_id?: string | null
          status?: Database["public"]["Enums"]["verifier_tfn_status"]
          submitted_at?: string | null
          telnyx_number_id?: string | null
          telnyx_verification_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_tfns_sold_to_account_id_fkey"
            columns: ["sold_to_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifier_tfns_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_transactions: {
        Row: {
          amount_ngn: number
          balance_after: number
          created_at: string
          description: string | null
          id: string
          tfn_id: string | null
          type: Database["public"]["Enums"]["verifier_tx_type"]
          verifier_id: string
          withdrawal_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          balance_after: number
          created_at?: string
          description?: string | null
          id?: string
          tfn_id?: string | null
          type: Database["public"]["Enums"]["verifier_tx_type"]
          verifier_id: string
          withdrawal_id?: string | null
        }
        Update: {
          amount_ngn?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          id?: string
          tfn_id?: string | null
          type?: Database["public"]["Enums"]["verifier_tx_type"]
          verifier_id?: string
          withdrawal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verifier_transactions_tfn_id_fkey"
            columns: ["tfn_id"]
            isOneToOne: false
            referencedRelation: "verifier_tfns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifier_transactions_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_wallets: {
        Row: {
          balance_ngn: number
          id: string
          lifetime_earned_ngn: number
          updated_at: string
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          balance_ngn?: number
          id?: string
          lifetime_earned_ngn?: number
          updated_at?: string
          verifier_id: string
        }
        Update: {
          balance_ngn?: number
          id?: string
          lifetime_earned_ngn?: number
          updated_at?: string
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_wallets_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: true
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifier_withdrawals: {
        Row: {
          admin_note: string | null
          amount_ngn: number
          created_at: string
          id: string
          paid_at: string | null
          paid_by: string | null
          requested_at: string
          status: Database["public"]["Enums"]["verifier_withdrawal_status"]
          updated_at: string
          verifier_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount_ngn: number
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["verifier_withdrawal_status"]
          updated_at?: string
          verifier_id: string
        }
        Update: {
          admin_note?: string | null
          amount_ngn?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["verifier_withdrawal_status"]
          updated_at?: string
          verifier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifier_withdrawals_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "verifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      verifiers: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          app_id: string | null
          attempt_count: number
          connection_id: string | null
          created_at: string
          event_type: string
          id: string
          payload: NonNullable<Json>
          processed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          app_id?: string | null
          attempt_count?: number
          connection_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          status?: string
        }
        Update: {
          app_id?: string | null
          attempt_count?: number
          connection_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_events_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_events_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "app_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      website_versions: {
        Row: {
          account_id: string
          blocks: Json | null
          builder_theme: Json | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          label: string | null
          resource_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          blocks?: Json | null
          builder_theme?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          label?: string | null
          resource_id: string
          version?: number
        }
        Update: {
          account_id?: string
          blocks?: Json | null
          builder_theme?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          label?: string | null
          resource_id?: string
          version?: number
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          id: string
          paid_at: string | null
          paid_by: string | null
          payout_account_snapshot: NonNullable<Json>
          seller_account_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          payout_account_snapshot: NonNullable<Json>
          seller_account_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          payout_account_snapshot?: NonNullable<Json>
          seller_account_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_requests_seller_account_id_fkey"
            columns: ["seller_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_api_keys: {
        Row: {
          account_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          rate_limit_per_minute: number
          revoked_at: string | null
          scopes: string[]
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          rate_limit_per_minute?: number
          revoked_at?: string | null
          scopes?: string[]
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          rate_limit_per_minute?: number
          revoked_at?: string | null
          scopes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "workspace_api_keys_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_spend_30d: { Args: { _account_id: string }; Returns: number }
      admin_attempt_audit: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_campaign_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          campaign_id: string
          delivered: number
          delivery_unconfirmed: number
          failed: number
          mms_count: number
          queued: number
          reserved_cost: number
          segments: number
          sent: number
          telnyx_cost: number
          tenant_cost: number
          total: number
        }[]
      }
      admin_campaign_stats_for: {
        Args: { _ids: string[] }
        Returns: {
          campaign_id: string
          delivered: number
          delivery_unconfirmed: number
          failed: number
          mms_count: number
          queued: number
          reserved_cost: number
          segments: number
          sent: number
          telnyx_cost: number
          tenant_cost: number
          total: number
        }[]
      }
      admin_finance_daily: {
        Args: { _days?: number }
        Returns: {
          carrier_cost: number
          day: string
          funded: number
          messages: number
          spent: number
        }[]
      }
      admin_finance_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_finance_tenants: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_id: string
          balance: number
          carrier_cost: number
          drift: number
          email: string
          funded: number
          funded_payments: number
          granted: number
          label: string
          last_funded_at: string
          ledger_balance: number
          messages: number
          pending_funding: number
          profit: number
          refunded: number
          spent: number
          topups: number
        }[]
      }
      admin_margin_audit: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_id: string
          charged: number
          email: string
          label: string
          margin: number
          messages: number
          mms_count: number
          segments: number
          true_cost: number
        }[]
      }
      apply_message_status_batch: { Args: { _rows: Json }; Returns: number }
      authenticate_workspace_api_key: {
        Args: {
          _key_hash: string
          _method: string
          _path: string
          _request_id: string
        }
        Returns: {
          account_id: string
          api_key_id: string
          rate_limit_per_minute: number
          scopes: string[]
        }[]
      }
      blog_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      blog_popular: {
        Args: { _limit?: number }
        Returns: {
          featured_image: string
          image_alt: string
          slug: string
          title: string
          topic: string
          visitors: number
          words: number
        }[]
      }
      blog_publish_due: { Args: Record<PropertyKey, never>; Returns: number }
      blog_record_event: {
        Args: {
          _event: string
          _session: string
          _slug: string
          _source: string
        }
        Returns: boolean
      }
      blog_role: { Args: Record<PropertyKey, never>; Returns: string }
      blog_schedule_next: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      blog_set_staff: {
        Args: { _role: string; _user: string }
        Returns: undefined
      }
      bulk_import_profiles: {
        Args: { _account_id: string; _list_id: string; _rows: Json }
        Returns: {
          upserted: number
        }[]
      }
      campaign_carrier_price_groups: {
        Args: { _campaign_id: string }
        Returns: {
          sender_used: string
          sent_day: string
        }[]
      }
      campaign_report_summary: { Args: { _campaign_id: string }; Returns: Json }
      can_read_app: { Args: { _app_id: string }; Returns: boolean }
      can_write_app: { Args: { _app_id: string }; Returns: boolean }
      charge_intl_number_renewals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      charge_receptionist_number_renewals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      charge_twilio_line_renewals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      claim_account_invites: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      claim_and_sell_verified_tfn: {
        Args: {
          _account_id: string
          _commission_pct: number
          _price_ngn: number
        }
        Returns: {
          commission_ngn: number
          country: string
          payout_ngn: number
          phone_number: string
          tfn_id: string
          verifier_id: string
        }[]
      }
      claim_campaign_messages: {
        Args: { _campaign_id: string; _limit: number }
        Returns: {
          attempt_number: number
          cost: number
          country_code: string
          force_sms: boolean
          id: string
          phone_e164: string
          rendered_body: string
          segments_count: number
        }[]
      }
      confirm_assistant_account_edit: {
        Args: { _account_id: string; _id: string; _user_id: string }
        Returns: Json
      }
      confirm_assistant_campaign_launch: {
        Args: {
          _account_id: string
          _choice: string
          _id: string
          _tos_version: string
          _user_agent: string
          _user_id: string
        }
        Returns: Json
      }
      confirm_assistant_operation: {
        Args: {
          _account_id: string
          _consent?: boolean
          _id: string
          _user_id: string
        }
        Returns: Json
      }
      create_api_sms_batch: {
        Args: {
          _account_id: string
          _api_key_id: string
          _body: string
          _metadata?: Json
          _name: string
          _recipients: Json
        }
        Returns: {
          accepted_count: number
          batch_id: string
          campaign_id: string
        }[]
      }
      create_or_append_support_ticket: {
        Args: {
          _account_id: string
          _email: string
          _message: string
          _name: string
          _previous?: string
          _source: string
          _subject: string
          _topic: string
        }
        Returns: Json
      }
      credit_seller: {
        Args: {
          _account_id: string
          _amount: number
          _description: string
          _listing_id: string
        }
        Returns: number
      }
      dashboard_stats: { Args: { p_account: string }; Returns: Json }
      debit_account: {
        Args: {
          _account_id: string
          _amount: number
          _campaign_id: string
          _description: string
        }
        Returns: number
      }
      debit_seller_withdrawal: {
        Args: {
          _account_id: string
          _amount: number
          _description: string
          _withdrawal_id: string
        }
        Returns: number
      }
      decrypt_twilio_token: { Args: { _cipher: string }; Returns: string }
      delete_contact_list: {
        Args: {
          _account_id: string
          _list_id: string
          _with_contacts?: boolean
        }
        Returns: number
      }
      delete_contact_lists: {
        Args: {
          _account_id: string
          _list_ids: string[]
          _with_contacts?: boolean
        }
        Returns: number
      }
      delete_contact_lists_step: {
        Args: {
          _account_id: string
          _batch?: number
          _list_ids: string[]
          _with_contacts: boolean
        }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      delete_receptionist_assistant: {
        Args: { _account_id: string; _assistant_id: string }
        Returns: undefined
      }
      edit_receptionist_assistant: {
        Args: {
          _account_id: string
          _assistant_id: string
          _configuration: Json
        }
        Returns: undefined
      }
      eligible_country_counts: {
        Args: { _account_id: string; _audience: Json }
        Returns: {
          country_code: string
          recipients: number
        }[]
      }
      eligible_profile_ids: {
        Args: { _account_id: string; _audience: Json }
        Returns: {
          country_code: string
          custom_fields: Json
          first_name: string
          last_name: string
          phone_e164: string
          profile_id: string
        }[]
      }
      eligible_profile_ids_page: {
        Args: {
          _account_id: string
          _audience: Json
          _limit?: number
          _offset?: number
        }
        Returns: {
          country_code: string
          custom_fields: Json
          first_name: string
          last_name: string
          phone_e164: string
          profile_id: string
        }[]
      }
      email_activate_bundle: {
        Args: {
          _account: string
          _contacts: number
          _limit: number
          _plan: string
          _price: number
        }
        Returns: undefined
      }
      email_apply_event: {
        Args: {
          _at: string
          _event: string
          _event_id: string
          _reason?: string
          _recipient: string
        }
        Returns: undefined
      }
      email_arm_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      email_campaign_report: { Args: { _id: string }; Returns: Json }
      email_claim_batch: {
        Args: Record<PropertyKey, never>
        Returns: {
          accepted_at: string | null
          account_id: string
          campaign_id: string
          clicked_at: string | null
          created_at: string
          delivered_at: string | null
          email: string
          first_name: string | null
          id: string
          last_error: string | null
          opened_at: string | null
          profile_id: string | null
          provider_id: string | null
          status: string
          token: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "email_recipients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      email_finish_campaigns: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      email_queue_campaign: {
        Args: { _account: string; _id: string; _schedule?: string }
        Returns: number
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      email_recipient_eligible: { Args: { _id: string }; Returns: boolean }
      email_renew_bundles: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      email_reserve_test: { Args: { _account: string }; Returns: undefined }
      email_unsubscribe: { Args: { _token: string }; Returns: undefined }
      email_wake_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      encrypt_twilio_token: { Args: { _plain: string }; Returns: string }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      ensure_verifier_wallet: {
        Args: { _verifier_id: string }
        Returns: string
      }
      get_acting_account_id: { Args: { _user_id: string }; Returns: string }
      has_account_access: {
        Args: {
          _account_id: string
          _min_role?: Database["public"]["Enums"]["account_member_role"]
        }
        Returns: boolean
      }
      has_account_permission: {
        Args: { _account_id: string; _key: string }
        Returns: boolean
      }
      has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      has_workspace_permission: {
        Args: { _key: string; _owner_account_id: string }
        Returns: boolean
      }
      is_admin_or_service: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lease_twilio_inventory: {
        Args: { _account_id: string; _phone_sid: string }
        Returns: boolean
      }
      link_domain_filter_stats: {
        Args: { _domains: string[] }
        Returns: {
          domain: string
          filtered: number
          total: number
        }[]
      }
      mark_verifier_withdrawal_paid: {
        Args: { _admin_note?: string; _withdrawal_id: string }
        Returns: number
      }
      merge_support_ticket: {
        Args: { _source: string; _target: string }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_eligible_country_counts: {
        Args: { _audience: Json }
        Returns: {
          country_code: string
          recipients: number
        }[]
      }
      my_eligible_profile_count: { Args: { _audience: Json }; Returns: number }
      my_eligible_profile_ids: {
        Args: { _audience: Json }
        Returns: {
          country_code: string
          first_name: string
          last_name: string
          phone_e164: string
          profile_id: string
        }[]
      }
      my_eligible_profile_ids_page: {
        Args: { _audience: Json; _limit?: number; _offset?: number }
        Returns: {
          country_code: string
          custom_fields: Json
          first_name: string
          last_name: string
          phone_e164: string
          profile_id: string
        }[]
      }
      number_filtered_by_networks: {
        Args: { _phone: string }
        Returns: boolean
      }
      own_account_not_suspended: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      persist_inbound_sms: {
        Args: { _messages: Json }
        Returns: {
          account_id: string
        }[]
      }
      profiles_match_query: {
        Args: { _account_id: string; _query: Json }
        Returns: string[]
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_campaign_carrier_prices: {
        Args: { _campaign_id: string; _rows: Json }
        Returns: number
      }
      record_link_click: {
        Args: { _code: string }
        Returns: {
          campaign_id: string
          message_id: string
          url: string
        }[]
      }
      refund_message_charge: { Args: { _message_id: string }; Returns: number }
      reject_verifier_withdrawal: {
        Args: { _admin_note: string; _withdrawal_id: string }
        Returns: undefined
      }
      release_dispatch_lock:
        | { Args: Record<PropertyKey, never>; Returns: undefined }
        | { Args: { _name: string }; Returns: undefined }
      release_unpaid_twilio_lines: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reserve_twilio_inventory: {
        Args: { _account_id: string; _phone_number?: string; _price?: number }
        Returns: {
          assigned_account_id: string | null
          assignment_state: string
          available: boolean
          created_at: string
          last_error: string | null
          lease_until: string | null
          owner_account_sid: string
          phone_number: string
          phone_sid: string
          synced_at: string
          verification_sid: string | null
          verification_status: string
        }
        SetofOptions: {
          from: "*"
          to: "twilio_verified_inventory"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reverse_refunded_payment: {
        Args: { _note: string; _payment_id: string }
        Returns: number
      }
      save_smart_sending_settings: {
        Args: { _account: string; _enabled: boolean; _hours: number }
        Returns: undefined
      }
      select_receptionist_assistant: {
        Args: { _account_id: string; _assistant_id: string }
        Returns: undefined
      }
      settle_whop_topup: {
        Args: {
          _amount: number
          _checkout_id: string
          _payment_id: string
          _reference: string
          _transaction_id: string
        }
        Returns: boolean
      }
      sms_send_protection_verdict: {
        Args: { _campaign: string; _message: string; _phone: string }
        Returns: string
      }
      spam_gate_can_send: { Args: { _campaign_id: string }; Returns: boolean }
      spam_gate_claim: {
        Args: { _campaign_id: string; _limit: number }
        Returns: {
          attempt_number: number
          cost: number
          country_code: string
          force_sms: boolean
          id: string
          phone_e164: string
          rendered_body: string
          segments_count: number
        }[]
      }
      spam_gate_do_pause: {
        Args: { _campaign_id: string; _kind: string }
        Returns: undefined
      }
      spam_gate_enroll: { Args: { _campaign_id: string }; Returns: boolean }
      spam_gate_outbox_due: {
        Args: { _limit: number }
        Returns: {
          account_id: string
          attempts: number
          campaign_id: string
          created_at: string
          id: string
          last_error: string | null
          next_retry_at: string | null
          payload: Json | null
          queue_message_id: number | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "campaign_spam_email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      spam_gate_outbox_enqueue: {
        Args: { _outbox_id: string; _payload: Json }
        Returns: number
      }
      spam_gate_outbox_mark: {
        Args: {
          _error: string
          _expected_status: string
          _outbox_id: string
          _retry_delay_seconds: number
          _status: string
        }
        Returns: boolean
      }
      spam_gate_record_receipt: {
        Args: {
          _campaign_id: string
          _error_code: string
          _finalized_at: string
          _message_id: string
          _provider_message_id: string
          _provider_status: string
        }
        Returns: string
      }
      spam_gate_refresh: { Args: { _campaign_id: string }; Returns: undefined }
      spam_gate_resume_timeout: {
        Args: {
          _account_id: string
          _body: string
          _campaign_id: string
          _status: string
        }
        Returns: boolean
      }
      spam_gate_set_expected_total: {
        Args: { _campaign_id: string; _total: number }
        Returns: undefined
      }
      spam_gate_state: {
        Args: { _campaign_id: string }
        Returns: {
          enrolled: boolean
          expected_total: number
          finalized_count: number
          outstanding_count: number
          spam_count: number
          state: string
          submitted_count: number
          waiting_since: string
        }[]
      }
      submit_assisted_number_request: {
        Args: {
          _account_id: string
          _country: string
          _number_type: string
          _purpose: string
          _requested_by: string
          _requested_number: string
        }
        Returns: string
      }
      topup_account: {
        Args: { _account_id: string; _amount: number; _description: string }
        Returns: number
      }
      try_acquire_dispatch_lock:
        | { Args: Record<PropertyKey, never>; Returns: boolean }
        | { Args: { _name: string }; Returns: boolean }
      unplanned_recipients_page: {
        Args: {
          _account_id: string
          _audience: Json
          _campaign_id: string
          _limit?: number
        }
        Returns: {
          country_code: string
          custom_fields: Json
          first_name: string
          last_name: string
          phone_e164: string
          profile_id: string
          remaining: number
        }[]
      }
    }
    Enums: {
      account_member_role: "viewer" | "editor" | "admin"
      app_role: "admin" | "user"
      authority_asset_status:
        | "idea"
        | "research"
        | "creation"
        | "review"
        | "published"
        | "distribution"
        | "promotion"
        | "performance_review"
      authority_mention_link: "linked" | "unlinked" | "unknown"
      authority_opp_type:
        | "resource_mention"
        | "guest_article"
        | "product_listing"
        | "integration_listing"
        | "partnership"
        | "template_resource"
        | "tool_recommendation"
        | "expert_contribution"
        | "podcast"
        | "interview"
        | "digital_pr"
        | "community"
        | "competitor_mention"
        | "link_reclamation"
      authority_quality:
        | "high_value"
        | "relevant"
        | "low_priority"
        | "avoid"
        | "unrated"
      authority_sentiment: "positive" | "neutral" | "negative" | "unknown"
      authority_stage:
        | "identified"
        | "researched"
        | "qualified"
        | "pitch_ready"
        | "contacted"
        | "follow_up"
        | "responded"
        | "link_earned"
        | "not_a_fit"
        | "archived"
      content_kind:
        | "article"
        | "guide"
        | "tutorial"
        | "pillar"
        | "glossary"
        | "case_study"
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "scheduled"
        | "published"
        | "archived"
      gap_status: "not_created" | "planned" | "in_progress" | "covered"
      number_request_country: "US" | "CA"
      number_request_status: "pending" | "approved" | "rejected" | "provisioned"
      number_request_type: "toll_free" | "ten_dlc" | "short_code"
      phone_number_status: "active" | "pending" | "released"
      phone_number_type: "toll_free" | "personal"
      plan_funnel: "awareness" | "consideration" | "decision" | "conversion"
      plan_intent:
        | "informational"
        | "commercial"
        | "product"
        | "comparison"
        | "transactional"
      plan_priority: "high" | "medium" | "low"
      plan_role:
        | "pillar"
        | "foundational"
        | "practical"
        | "commercial"
        | "template"
      plan_status:
        | "idea"
        | "planned"
        | "brief_ready"
        | "writing"
        | "in_review"
        | "ready_to_publish"
        | "published"
        | "updating"
        | "archived"
      sender_id_status: "pending" | "approved" | "rejected"
      verifier_tfn_status:
        | "assigned"
        | "pending_verification"
        | "verified"
        | "sold"
        | "rejected"
      verifier_tx_type:
        | "sale_credit"
        | "commission"
        | "withdrawal_debit"
        | "adjustment"
      verifier_withdrawal_status: "pending" | "paid" | "rejected"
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
      account_member_role: ["viewer", "editor", "admin"],
      app_role: ["admin", "user"],
      authority_asset_status: [
        "idea",
        "research",
        "creation",
        "review",
        "published",
        "distribution",
        "promotion",
        "performance_review",
      ],
      authority_mention_link: ["linked", "unlinked", "unknown"],
      authority_opp_type: [
        "resource_mention",
        "guest_article",
        "product_listing",
        "integration_listing",
        "partnership",
        "template_resource",
        "tool_recommendation",
        "expert_contribution",
        "podcast",
        "interview",
        "digital_pr",
        "community",
        "competitor_mention",
        "link_reclamation",
      ],
      authority_quality: [
        "high_value",
        "relevant",
        "low_priority",
        "avoid",
        "unrated",
      ],
      authority_sentiment: ["positive", "neutral", "negative", "unknown"],
      authority_stage: [
        "identified",
        "researched",
        "qualified",
        "pitch_ready",
        "contacted",
        "follow_up",
        "responded",
        "link_earned",
        "not_a_fit",
        "archived",
      ],
      content_kind: [
        "article",
        "guide",
        "tutorial",
        "pillar",
        "glossary",
        "case_study",
      ],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "scheduled",
        "published",
        "archived",
      ],
      gap_status: ["not_created", "planned", "in_progress", "covered"],
      number_request_country: ["US", "CA"],
      number_request_status: ["pending", "approved", "rejected", "provisioned"],
      number_request_type: ["toll_free", "ten_dlc", "short_code"],
      phone_number_status: ["active", "pending", "released"],
      phone_number_type: ["toll_free", "personal"],
      plan_funnel: ["awareness", "consideration", "decision", "conversion"],
      plan_intent: [
        "informational",
        "commercial",
        "product",
        "comparison",
        "transactional",
      ],
      plan_priority: ["high", "medium", "low"],
      plan_role: [
        "pillar",
        "foundational",
        "practical",
        "commercial",
        "template",
      ],
      plan_status: [
        "idea",
        "planned",
        "brief_ready",
        "writing",
        "in_review",
        "ready_to_publish",
        "published",
        "updating",
        "archived",
      ],
      sender_id_status: ["pending", "approved", "rejected"],
      verifier_tfn_status: [
        "assigned",
        "pending_verification",
        "verified",
        "sold",
        "rejected",
      ],
      verifier_tx_type: [
        "sale_credit",
        "commission",
        "withdrawal_debit",
        "adjustment",
      ],
      verifier_withdrawal_status: ["pending", "paid", "rejected"],
    },
  },
} as const
