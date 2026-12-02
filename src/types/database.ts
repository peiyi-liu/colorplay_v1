export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      achievement_definitions: {
        Row: {
          badge_key: string
          created_at: string
          description: string
          display_name: string
          id: string
          rule_parameters: Json
          rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          rule_version: number
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["achievement_definition_status"]
          visibility: Database["public"]["Enums"]["achievement_visibility"]
        }
        Insert: {
          badge_key: string
          created_at?: string
          description: string
          display_name: string
          id: string
          rule_parameters: Json
          rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          rule_version: number
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["achievement_definition_status"]
          visibility: Database["public"]["Enums"]["achievement_visibility"]
        }
        Update: {
          badge_key?: string
          created_at?: string
          description?: string
          display_name?: string
          id?: string
          rule_parameters?: Json
          rule_type?: Database["public"]["Enums"]["achievement_rule_type"]
          rule_version?: number
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["achievement_definition_status"]
          visibility?: Database["public"]["Enums"]["achievement_visibility"]
        }
        Relationships: []
      }
      achievement_progress: {
        Row: {
          achievement_definition_id: string
          computed_at: string
          current_value: number
          definition_version: number
          last_source_id: string | null
          last_source_type:
            | Database["public"]["Enums"]["achievement_source_type"]
            | null
          state: Database["public"]["Enums"]["achievement_progress_state"]
          target_value: number
          user_id: string
        }
        Insert: {
          achievement_definition_id: string
          computed_at?: string
          current_value: number
          definition_version: number
          last_source_id?: string | null
          last_source_type?:
            | Database["public"]["Enums"]["achievement_source_type"]
            | null
          state: Database["public"]["Enums"]["achievement_progress_state"]
          target_value: number
          user_id: string
        }
        Update: {
          achievement_definition_id?: string
          computed_at?: string
          current_value?: number
          definition_version?: number
          last_source_id?: string | null
          last_source_type?:
            | Database["public"]["Enums"]["achievement_source_type"]
            | null
          state?: Database["public"]["Enums"]["achievement_progress_state"]
          target_value?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievement_progress_achievement_definition_id_fkey"
            columns: ["achievement_definition_id"]
            isOneToOne: false
            referencedRelation: "achievement_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievement_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      achievement_unlocks: {
        Row: {
          achievement_definition_id: string
          definition_version: number
          id: string
          source_id: string
          source_type: Database["public"]["Enums"]["achievement_source_type"]
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_definition_id: string
          definition_version: number
          id?: string
          source_id: string
          source_type: Database["public"]["Enums"]["achievement_source_type"]
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_definition_id?: string
          definition_version?: number
          id?: string
          source_id?: string
          source_type?: Database["public"]["Enums"]["achievement_source_type"]
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievement_unlocks_achievement_definition_id_fkey"
            columns: ["achievement_definition_id"]
            isOneToOne: false
            referencedRelation: "achievement_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievement_unlocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_events: {
        Row: {
          action: string
          actor_principal_id: string | null
          actor_type: Database["public"]["Enums"]["admin_actor_type"]
          admin_session_id: string | null
          auth_session_id: string | null
          before_after_redacted: Json | null
          compensates_event_id: string | null
          correlation_id: string | null
          id: string
          mfa_age_seconds: number | null
          occurred_at: string
          reason_or_purpose_redacted: string | null
          request_id: string
          result: string
          runbook_operation_id: string | null
          source_summary_redacted: string | null
          target_principal_id: string | null
          target_type: string
        }
        Insert: {
          action: string
          actor_principal_id?: string | null
          actor_type: Database["public"]["Enums"]["admin_actor_type"]
          admin_session_id?: string | null
          auth_session_id?: string | null
          before_after_redacted?: Json | null
          compensates_event_id?: string | null
          correlation_id?: string | null
          id?: string
          mfa_age_seconds?: number | null
          occurred_at?: string
          reason_or_purpose_redacted?: string | null
          request_id?: string
          result: string
          runbook_operation_id?: string | null
          source_summary_redacted?: string | null
          target_principal_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          actor_principal_id?: string | null
          actor_type?: Database["public"]["Enums"]["admin_actor_type"]
          admin_session_id?: string | null
          auth_session_id?: string | null
          before_after_redacted?: Json | null
          compensates_event_id?: string | null
          correlation_id?: string | null
          id?: string
          mfa_age_seconds?: number | null
          occurred_at?: string
          reason_or_purpose_redacted?: string | null
          request_id?: string
          result?: string
          runbook_operation_id?: string | null
          source_summary_redacted?: string | null
          target_principal_id?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_events_actor_principal_id_fkey"
            columns: ["actor_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_audit_events_compensates_event_id_fkey"
            columns: ["compensates_event_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_audit_events_target_principal_id_fkey"
            columns: ["target_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_principals: {
        Row: {
          created_at: string
          id: string
          tombstoned_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          tombstoned_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          tombstoned_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      admin_command_authorizations: {
        Row: {
          actor_principal_id: string
          auth_session_id: string
          bound_factor_id_snapshot: string
          command_name: string
          consumed_at: string | null
          expires_at: string
          id: string
          idempotency_key: string
          issued_at: string
          request_hash: string
        }
        Insert: {
          actor_principal_id: string
          auth_session_id: string
          bound_factor_id_snapshot: string
          command_name: string
          consumed_at?: string | null
          expires_at: string
          id?: string
          idempotency_key: string
          issued_at?: string
          request_hash: string
        }
        Update: {
          actor_principal_id?: string
          auth_session_id?: string
          bound_factor_id_snapshot?: string
          command_name?: string
          consumed_at?: string | null
          expires_at?: string
          id?: string
          idempotency_key?: string
          issued_at?: string
          request_hash?: string
        }
        Relationships: []
      }
      admin_command_executions: {
        Row: {
          actor_principal_id: string
          audit_event_id: string | null
          command_name: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          receipt_id: string | null
          redacted_result_receipt: Json | null
          request_hash: string
          request_id: string
          result_code: string | null
        }
        Insert: {
          actor_principal_id: string
          audit_event_id?: string | null
          command_name: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          receipt_id?: string | null
          redacted_result_receipt?: Json | null
          request_hash: string
          request_id?: string
          result_code?: string | null
        }
        Update: {
          actor_principal_id?: string
          audit_event_id?: string | null
          command_name?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          receipt_id?: string | null
          redacted_result_receipt?: Json | null
          request_hash?: string
          request_id?: string
          result_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_command_executions_actor_principal_id_fkey"
            columns: ["actor_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_command_executions_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "admin_command_authorizations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_denial_counters: {
        Row: {
          count: number
          resource_key: string
          safe_reason_code: string
          window_ends_at: string
          window_started_at: string
        }
        Insert: {
          count?: number
          resource_key: string
          safe_reason_code: string
          window_ends_at?: string
          window_started_at?: string
        }
        Update: {
          count?: number
          resource_key?: string
          safe_reason_code?: string
          window_ends_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      admin_invitations: {
        Row: {
          accepted_at: string | null
          accepted_principal_id: string | null
          created_at: string
          expires_at: string
          id: string
          invited_email: string
          issuer_principal_id: string
          revoked_at: string | null
          status: Database["public"]["Enums"]["admin_invitation_status"]
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_principal_id?: string | null
          created_at?: string
          expires_at: string
          id?: string
          invited_email: string
          issuer_principal_id: string
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["admin_invitation_status"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_principal_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_email?: string
          issuer_principal_id?: string
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["admin_invitation_status"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_invitations_accepted_principal_id_fkey"
            columns: ["accepted_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_invitations_issuer_principal_id_fkey"
            columns: ["issuer_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_security_identities: {
        Row: {
          admin_user_id: string
          audit_principal_id: string
          bound_factor_id: string | null
          created_at: string
          failed_totp_attempts: number
          lifecycle_version: number
          locked_until: string | null
          state: Database["public"]["Enums"]["admin_identity_state"]
          updated_at: string
        }
        Insert: {
          admin_user_id: string
          audit_principal_id: string
          bound_factor_id?: string | null
          created_at?: string
          failed_totp_attempts?: number
          lifecycle_version?: number
          locked_until?: string | null
          state?: Database["public"]["Enums"]["admin_identity_state"]
          updated_at?: string
        }
        Update: {
          admin_user_id?: string
          audit_principal_id?: string
          bound_factor_id?: string | null
          created_at?: string
          failed_totp_attempts?: number
          lifecycle_version?: number
          locked_until?: string | null
          state?: Database["public"]["Enums"]["admin_identity_state"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_security_identities_audit_principal_id_fkey"
            columns: ["audit_principal_id"]
            isOneToOne: true
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_security_operations: {
        Row: {
          attempt_count: number
          correlation_id: string | null
          created_at: string
          current_step: number
          id: string
          last_safe_error_code: string | null
          manual_retry_claim_token: string | null
          next_retry_at: string | null
          operation_type: Database["public"]["Enums"]["admin_operation_type"]
          state: Database["public"]["Enums"]["admin_operation_state"]
          target_principal_id: string
          updated_at: string
        }
        Insert: {
          attempt_count?: number
          correlation_id?: string | null
          created_at?: string
          current_step?: number
          id?: string
          last_safe_error_code?: string | null
          manual_retry_claim_token?: string | null
          next_retry_at?: string | null
          operation_type: Database["public"]["Enums"]["admin_operation_type"]
          state?: Database["public"]["Enums"]["admin_operation_state"]
          target_principal_id: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          correlation_id?: string | null
          created_at?: string
          current_step?: number
          id?: string
          last_safe_error_code?: string | null
          manual_retry_claim_token?: string | null
          next_retry_at?: string | null
          operation_type?: Database["public"]["Enums"]["admin_operation_type"]
          state?: Database["public"]["Enums"]["admin_operation_state"]
          target_principal_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_security_operations_target_principal_id_fkey"
            columns: ["target_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_sensitivity_catalog: {
        Row: {
          class: string
          column_name: string
          domain: string
          filterable: boolean
          mask_strategy: string | null
          resource: string
          searchable: boolean
          sortable: boolean
          surface: string
        }
        Insert: {
          class: string
          column_name: string
          domain: string
          filterable: boolean
          mask_strategy?: string | null
          resource: string
          searchable: boolean
          sortable: boolean
          surface: string
        }
        Update: {
          class?: string
          column_name?: string
          domain?: string
          filterable?: boolean
          mask_strategy?: string | null
          resource?: string
          searchable?: boolean
          sortable?: boolean
          surface?: string
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          absolute_expires_at: string
          admin_user_id: string
          audit_principal_id: string
          auth_session_id: string
          bound_factor_id_snapshot: string
          correlation_id: string | null
          created_at: string
          device_summary: string | null
          id: string
          last_activity_at: string
          last_totp_verified_at: string
          revoke_reason: string | null
          revoked_at: string | null
        }
        Insert: {
          absolute_expires_at: string
          admin_user_id: string
          audit_principal_id: string
          auth_session_id: string
          bound_factor_id_snapshot: string
          correlation_id?: string | null
          created_at?: string
          device_summary?: string | null
          id?: string
          last_activity_at?: string
          last_totp_verified_at?: string
          revoke_reason?: string | null
          revoked_at?: string | null
        }
        Update: {
          absolute_expires_at?: string
          admin_user_id?: string
          audit_principal_id?: string
          auth_session_id?: string
          bound_factor_id_snapshot?: string
          correlation_id?: string | null
          created_at?: string
          device_summary?: string | null
          id?: string
          last_activity_at?: string
          last_totp_verified_at?: string
          revoke_reason?: string | null
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_sessions_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "admin_security_identities"
            referencedColumns: ["admin_user_id"]
          },
          {
            foreignKeyName: "admin_sessions_audit_principal_id_fkey"
            columns: ["audit_principal_id"]
            isOneToOne: false
            referencedRelation: "admin_audit_principals"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_banks: {
        Row: {
          chapter_id: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          kind: string
          section_id: string | null
          selection_settings: Json
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          kind: string
          section_id?: string | null
          selection_settings?: Json
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          chapter_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          kind?: string
          section_id?: string | null
          selection_settings?: Json
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessment_banks_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_banks_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_attempts: {
        Row: {
          assignment_id: string
          attempt_number: number
          completed_at: string | null
          id: string
          live_session_id: string | null
          passed: boolean | null
          quiz_session_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["assignment_attempt_status"]
          user_id: string
        }
        Insert: {
          assignment_id: string
          attempt_number: number
          completed_at?: string | null
          id?: string
          live_session_id?: string | null
          passed?: boolean | null
          quiz_session_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["assignment_attempt_status"]
          user_id: string
        }
        Update: {
          assignment_id?: string
          attempt_number?: number
          completed_at?: string | null
          id?: string
          live_session_id?: string | null
          passed?: boolean | null
          quiz_session_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["assignment_attempt_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_attempts_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_attempts_live_session_fk"
            columns: ["live_session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_attempts_quiz_session_id_fkey"
            columns: ["quiz_session_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "assignment_attempts_quiz_session_id_fkey"
            columns: ["quiz_session_id"]
            isOneToOne: false
            referencedRelation: "quiz_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_targets: {
        Row: {
          assignment_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          assignment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_targets_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_targets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          activity_type: Database["public"]["Enums"]["assignment_activity_type"]
          attempt_limit: number | null
          available_from: string | null
          classroom_id: string
          created_at: string
          deadline_at: string | null
          id: string
          live_activity_id: string | null
          owner_teacher_id: string
          passing_rule: Json
          quiz_template_id: string | null
          rules_version: string
          status: Database["public"]["Enums"]["assignment_status"]
          title: string
          updated_at: string
        }
        Insert: {
          activity_type: Database["public"]["Enums"]["assignment_activity_type"]
          attempt_limit?: number | null
          available_from?: string | null
          classroom_id: string
          created_at?: string
          deadline_at?: string | null
          id?: string
          live_activity_id?: string | null
          owner_teacher_id: string
          passing_rule: Json
          quiz_template_id?: string | null
          rules_version?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          title: string
          updated_at?: string
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["assignment_activity_type"]
          attempt_limit?: number | null
          available_from?: string | null
          classroom_id?: string
          created_at?: string
          deadline_at?: string | null
          id?: string
          live_activity_id?: string | null
          owner_teacher_id?: string
          passing_rule?: Json
          quiz_template_id?: string | null
          rules_version?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_live_activity_fk"
            columns: ["live_activity_id"]
            isOneToOne: false
            referencedRelation: "live_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_owner_teacher_id_fkey"
            columns: ["owner_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_quiz_template_id_fkey"
            columns: ["quiz_template_id"]
            isOneToOne: false
            referencedRelation: "quiz_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      avatar_frames: {
        Row: {
          cost_tokens: number
          created_at: string
          gradient_end: string
          gradient_start: string
          id: string
          name: string
          sort_order: number
          stable_code: string
          status: string
        }
        Insert: {
          cost_tokens: number
          created_at?: string
          gradient_end: string
          gradient_start: string
          id: string
          name: string
          sort_order: number
          stable_code: string
          status: string
        }
        Update: {
          cost_tokens?: number
          created_at?: string
          gradient_end?: string
          gradient_start?: string
          id?: string
          name?: string
          sort_order?: number
          stable_code?: string
          status?: string
        }
        Relationships: []
      }
      blooks: {
        Row: {
          cost_tokens: number
          created_at: string
          emoji: string
          id: string
          name: string
          sort_order: number
          stable_code: string
          status: string
        }
        Insert: {
          cost_tokens: number
          created_at?: string
          emoji: string
          id: string
          name: string
          sort_order: number
          stable_code: string
          status: string
        }
        Update: {
          cost_tokens?: number
          created_at?: string
          emoji?: string
          id?: string
          name?: string
          sort_order?: number
          stable_code?: string
          status?: string
        }
        Relationships: []
      }
      chapter_challenge_finalize_facts: {
        Row: {
          challenge_fingerprint: string | null
          chapter_id: string
          correct_count: number
          created_at: string
          finalized_at: string
          question_count: number
          session_id: string
          template_id: string
          user_id: string
        }
        Insert: {
          challenge_fingerprint?: string | null
          chapter_id: string
          correct_count: number
          created_at?: string
          finalized_at: string
          question_count: number
          session_id: string
          template_id: string
          user_id: string
        }
        Update: {
          challenge_fingerprint?: string | null
          chapter_id?: string
          correct_count?: number
          created_at?: string
          finalized_at?: string
          question_count?: number
          session_id?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_challenge_finalize_facts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_challenge_finalize_facts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "chapter_challenge_finalize_facts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "quiz_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_challenge_finalize_facts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "quiz_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_challenge_finalize_facts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "chapters_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_join_rate_limits: {
        Row: {
          failure_count: number
          scope: string
          subject_hash: string
          updated_at: string
          window_started_at: string
        }
        Insert: {
          failure_count?: number
          scope: string
          subject_hash: string
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          failure_count?: number
          scope?: string
          subject_hash?: string
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      classroom_members: {
        Row: {
          activated_at: string
          classroom_id: string
          created_at: string
          deactivated_at: string | null
          joined_at: string
          last_join_request_id: string
          member_ref: string
          member_role: Database["public"]["Enums"]["classroom_member_role"]
          status: Database["public"]["Enums"]["classroom_member_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          activated_at?: string
          classroom_id: string
          created_at?: string
          deactivated_at?: string | null
          joined_at?: string
          last_join_request_id: string
          member_ref?: string
          member_role: Database["public"]["Enums"]["classroom_member_role"]
          status?: Database["public"]["Enums"]["classroom_member_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string
          classroom_id?: string
          created_at?: string
          deactivated_at?: string | null
          joined_at?: string
          last_join_request_id?: string
          member_ref?: string
          member_role?: Database["public"]["Enums"]["classroom_member_role"]
          status?: Database["public"]["Enums"]["classroom_member_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_members_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          created_at: string
          id: string
          join_code: string | null
          join_code_hash: string
          join_code_rotated_at: string
          join_code_version: number
          name: string
          owner_teacher_id: string
          status: Database["public"]["Enums"]["classroom_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          join_code?: string | null
          join_code_hash: string
          join_code_rotated_at?: string
          join_code_version?: number
          name: string
          owner_teacher_id: string
          status?: Database["public"]["Enums"]["classroom_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          join_code?: string | null
          join_code_hash?: string
          join_code_rotated_at?: string
          join_code_version?: number
          name?: string
          owner_teacher_id?: string
          status?: Database["public"]["Enums"]["classroom_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_owner_teacher_id_fkey"
            columns: ["owner_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_draft_deletion_requests: {
        Row: {
          actor_user_id: string
          created_at: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Insert: {
          actor_user_id: string
          created_at?: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Update: {
          actor_user_id?: string
          created_at?: string
          request_hash?: string
          request_id?: string
          result_receipt?: Json
        }
        Relationships: []
      }
      content_draft_requests: {
        Row: {
          actor_user_id: string
          auth_session_id: string
          created_at: string
          draft_id: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Insert: {
          actor_user_id: string
          auth_session_id: string
          created_at?: string
          draft_id: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Update: {
          actor_user_id?: string
          auth_session_id?: string
          created_at?: string
          draft_id?: string
          request_hash?: string
          request_id?: string
          result_receipt?: Json
        }
        Relationships: [
          {
            foreignKeyName: "content_draft_requests_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "content_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
      content_drafts: {
        Row: {
          actor_user_id: string
          base_version: number | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          payload: Json
          revision: number
          source: string
          stable_code: string
          updated_at: string
        }
        Insert: {
          actor_user_id: string
          base_version?: number | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          payload: Json
          revision?: number
          source: string
          stable_code: string
          updated_at?: string
        }
        Update: {
          actor_user_id?: string
          base_version?: number | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          payload?: Json
          revision?: number
          source?: string
          stable_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_import_runs: {
        Row: {
          actor_user_id: string
          auth_session_id: string
          commit_request_id: string | null
          committed_at: string | null
          created_at: string
          id: string
          normalized_items: Json
          preview: Json
          preview_request_id: string
          result_receipt: Json | null
          source_filename: string
          source_sha256: string
          status: string
        }
        Insert: {
          actor_user_id: string
          auth_session_id: string
          commit_request_id?: string | null
          committed_at?: string | null
          created_at?: string
          id?: string
          normalized_items: Json
          preview: Json
          preview_request_id: string
          result_receipt?: Json | null
          source_filename: string
          source_sha256: string
          status?: string
        }
        Update: {
          actor_user_id?: string
          auth_session_id?: string
          commit_request_id?: string | null
          committed_at?: string | null
          created_at?: string
          id?: string
          normalized_items?: Json
          preview?: Json
          preview_request_id?: string
          result_receipt?: Json | null
          source_filename?: string
          source_sha256?: string
          status?: string
        }
        Relationships: []
      }
      content_import_upload_runs: {
        Row: {
          actor_user_id: string
          auth_session_id: string
          created_at: string
          expires_at: string
          id: string
          object_path: string
          request_id: string
          source_bytes: number
          source_filename: string
          source_mime_type: string
          status: string
        }
        Insert: {
          actor_user_id: string
          auth_session_id: string
          created_at?: string
          expires_at?: string
          id?: string
          object_path: string
          request_id: string
          source_bytes: number
          source_filename: string
          source_mime_type: string
          status?: string
        }
        Update: {
          actor_user_id?: string
          auth_session_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          object_path?: string
          request_id?: string
          source_bytes?: number
          source_filename?: string
          source_mime_type?: string
          status?: string
        }
        Relationships: []
      }
      content_imports: {
        Row: {
          created_at: string
          created_ids: Json
          dry_run: boolean
          error_rows: number
          filename: string
          id: string
          request_id: string
          row_errors: Json
          status: Database["public"]["Enums"]["content_import_status"]
          teacher_id: string
          total_rows: number
          valid_rows: number
          warning_rows: number
        }
        Insert: {
          created_at?: string
          created_ids?: Json
          dry_run?: boolean
          error_rows: number
          filename: string
          id?: string
          request_id: string
          row_errors?: Json
          status: Database["public"]["Enums"]["content_import_status"]
          teacher_id: string
          total_rows: number
          valid_rows: number
          warning_rows?: number
        }
        Update: {
          created_at?: string
          created_ids?: Json
          dry_run?: boolean
          error_rows?: number
          filename?: string
          id?: string
          request_id?: string
          row_errors?: Json
          status?: Database["public"]["Enums"]["content_import_status"]
          teacher_id?: string
          total_rows?: number
          valid_rows?: number
          warning_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_imports_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_media_assets: {
        Row: {
          created_by: string
          has_alpha: boolean
          height: number
          id: string
          manifest_sha256: string
          master_object_path: string
          pixel_semantic_sha256: string
          processor_version: string
          semantic_role: string
          source_bytes: number
          source_mime_type: string
          source_sha256: string
          upload_run_id: string
          verified_at: string
          width: number
        }
        Insert: {
          created_by: string
          has_alpha: boolean
          height: number
          id: string
          manifest_sha256: string
          master_object_path: string
          pixel_semantic_sha256: string
          processor_version: string
          semantic_role: string
          source_bytes: number
          source_mime_type: string
          source_sha256: string
          upload_run_id: string
          verified_at?: string
          width: number
        }
        Update: {
          created_by?: string
          has_alpha?: boolean
          height?: number
          id?: string
          manifest_sha256?: string
          master_object_path?: string
          pixel_semantic_sha256?: string
          processor_version?: string
          semantic_role?: string
          source_bytes?: number
          source_mime_type?: string
          source_sha256?: string
          upload_run_id?: string
          verified_at?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_media_assets_upload_run_id_fkey"
            columns: ["upload_run_id"]
            isOneToOne: true
            referencedRelation: "content_media_upload_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      content_media_upload_runs: {
        Row: {
          actor_user_id: string
          asset_id: string
          auth_session_id: string
          created_at: string
          expires_at: string
          failure_code: string | null
          id: string
          quarantine_object_path: string
          request_hash: string
          request_id: string
          result_receipt: Json | null
          semantic_role: string
          source_bytes: number
          source_filename: string
          source_mime_type: string
          status: string
          updated_at: string
        }
        Insert: {
          actor_user_id: string
          asset_id?: string
          auth_session_id: string
          created_at?: string
          expires_at?: string
          failure_code?: string | null
          id?: string
          quarantine_object_path: string
          request_hash: string
          request_id: string
          result_receipt?: Json | null
          semantic_role: string
          source_bytes: number
          source_filename: string
          source_mime_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          actor_user_id?: string
          asset_id?: string
          auth_session_id?: string
          created_at?: string
          expires_at?: string
          failure_code?: string | null
          id?: string
          quarantine_object_path?: string
          request_hash?: string
          request_id?: string
          result_receipt?: Json | null
          semantic_role?: string
          source_bytes?: number
          source_filename?: string
          source_mime_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_media_variants: {
        Row: {
          asset_id: string
          bytes: number
          height: number
          kind: string
          mime_type: string
          object_path: string
          quality_mode: string
          sha256: string
          structural_similarity_distortion: number | null
          width: number
        }
        Insert: {
          asset_id: string
          bytes: number
          height: number
          kind: string
          mime_type?: string
          object_path: string
          quality_mode: string
          sha256: string
          structural_similarity_distortion?: number | null
          width: number
        }
        Update: {
          asset_id?: string
          bytes?: number
          height?: number
          kind?: string
          mime_type?: string
          object_path?: string
          quality_mode?: string
          sha256?: string
          structural_similarity_distortion?: number | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_media_variants_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "content_media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      content_publication_events: {
        Row: {
          actor_id: string
          auth_session_id: string | null
          changed_fields: string[]
          content_id: string
          content_type: string
          created_at: string
          event_type: string
          id: string
          impact: string
          reason: string
          request_id: string
          version: number
          version_id: string | null
        }
        Insert: {
          actor_id: string
          auth_session_id?: string | null
          changed_fields?: string[]
          content_id: string
          content_type: string
          created_at?: string
          event_type: string
          id?: string
          impact?: string
          reason?: string
          request_id: string
          version: number
          version_id?: string | null
        }
        Update: {
          actor_id?: string
          auth_session_id?: string | null
          changed_fields?: string[]
          content_id?: string
          content_type?: string
          created_at?: string
          event_type?: string
          id?: string
          impact?: string
          reason?: string
          request_id?: string
          version?: number
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_publication_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_publication_events_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "content_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      content_publication_requests: {
        Row: {
          actor_user_id: string
          auth_session_id: string
          created_at: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Insert: {
          actor_user_id: string
          auth_session_id: string
          created_at?: string
          request_hash: string
          request_id: string
          result_receipt: Json
        }
        Update: {
          actor_user_id?: string
          auth_session_id?: string
          created_at?: string
          request_hash?: string
          request_id?: string
          result_receipt?: Json
        }
        Relationships: []
      }
      content_versions: {
        Row: {
          auth_session_id: string | null
          changed_fields: string[]
          content_id: string
          content_type: string
          created_at: string
          created_by: string | null
          frozen_payload: Json
          id: string
          impact: string
          payload_hash: string
          payload_schema_version: number
          previous_version: number | null
          reason: string
          request_id: string | null
          source_draft_id: string | null
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          version: number
        }
        Insert: {
          auth_session_id?: string | null
          changed_fields?: string[]
          content_id: string
          content_type: string
          created_at?: string
          created_by?: string | null
          frozen_payload: Json
          id?: string
          impact?: string
          payload_hash: string
          payload_schema_version?: number
          previous_version?: number | null
          reason?: string
          request_id?: string | null
          source_draft_id?: string | null
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          version: number
        }
        Update: {
          auth_session_id?: string | null
          changed_fields?: string[]
          content_id?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          frozen_payload?: Json
          id?: string
          impact?: string
          payload_hash?: string
          payload_schema_version?: number
          previous_version?: number | null
          reason?: string
          request_id?: string | null
          source_draft_id?: string | null
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_progression_settings: {
        Row: {
          course_id: string
          mode: string
          rules_version: string
          updated_at: string
        }
        Insert: {
          course_id: string
          mode?: string
          rules_version?: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          mode?: string
          rules_version?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_progression_settings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: true
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      external_activities: {
        Row: {
          chapter_id: string | null
          classroom_id: string | null
          created_at: string
          id: string
          owner_teacher_id: string
          status: Database["public"]["Enums"]["external_activity_status"]
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          chapter_id?: string | null
          classroom_id?: string | null
          created_at?: string
          id?: string
          owner_teacher_id: string
          status?: Database["public"]["Enums"]["external_activity_status"]
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          chapter_id?: string | null
          classroom_id?: string | null
          created_at?: string
          id?: string
          owner_teacher_id?: string
          status?: Database["public"]["Enums"]["external_activity_status"]
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_activities_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_activities_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_activities_owner_teacher_id_fkey"
            columns: ["owner_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hint_events: {
        Row: {
          created_at: string
          hint_level: number
          id: string
          question_version: number
          served_content: string
          session_question_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hint_level: number
          id?: string
          question_version: number
          served_content: string
          session_question_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          hint_level?: number
          id?: string
          question_version?: number
          served_content?: string
          session_question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hint_events_session_question_id_fkey"
            columns: ["session_question_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_question_id"]
          },
          {
            foreignKeyName: "hint_events_session_question_id_fkey"
            columns: ["session_question_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hint_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_activities: {
        Row: {
          created_at: string
          id: string
          owner_teacher_id: string
          question_display: string
          question_time_limit_seconds: number
          quiz_template_id: string
          rules_version: string
          scheduled_for: string | null
          section_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_teacher_id: string
          question_display?: string
          question_time_limit_seconds?: number
          quiz_template_id: string
          rules_version?: string
          scheduled_for?: string | null
          section_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_teacher_id?: string
          question_display?: string
          question_time_limit_seconds?: number
          quiz_template_id?: string
          rules_version?: string
          scheduled_for?: string | null
          section_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_activities_owner_teacher_id_fkey"
            columns: ["owner_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_activities_quiz_template_id_fkey"
            columns: ["quiz_template_id"]
            isOneToOne: false
            referencedRelation: "quiz_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_activities_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      live_answers: {
        Row: {
          answer_status: Database["public"]["Enums"]["quiz_answer_status"]
          id: string
          idempotency_key: string
          participant_id: string
          response_ms: number | null
          score_delta: number
          selected_option_id: string | null
          session_question_id: string
          submitted_at: string
        }
        Insert: {
          answer_status: Database["public"]["Enums"]["quiz_answer_status"]
          id?: string
          idempotency_key: string
          participant_id: string
          response_ms?: number | null
          score_delta?: number
          selected_option_id?: string | null
          session_question_id: string
          submitted_at?: string
        }
        Update: {
          answer_status?: Database["public"]["Enums"]["quiz_answer_status"]
          id?: string
          idempotency_key?: string
          participant_id?: string
          response_ms?: number | null
          score_delta?: number
          selected_option_id?: string | null
          session_question_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_answers_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "live_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_answers_session_question_id_fkey"
            columns: ["session_question_id"]
            isOneToOne: false
            referencedRelation: "live_session_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_join_throttle: {
        Row: {
          failure_count: number
          user_id: string
          window_started_at: string
        }
        Insert: {
          failure_count?: number
          user_id: string
          window_started_at?: string
        }
        Update: {
          failure_count?: number
          user_id?: string
          window_started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_join_throttle_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_participants: {
        Row: {
          current_streak: number
          eligible_from_position: number
          final_rank: number | null
          id: string
          joined_at: string
          left_at: string | null
          score: number
          session_id: string
          status: Database["public"]["Enums"]["live_participant_status"]
          team_number: number | null
          user_id: string
        }
        Insert: {
          current_streak?: number
          eligible_from_position?: number
          final_rank?: number | null
          id?: string
          joined_at?: string
          left_at?: string | null
          score?: number
          session_id: string
          status?: Database["public"]["Enums"]["live_participant_status"]
          team_number?: number | null
          user_id: string
        }
        Update: {
          current_streak?: number
          eligible_from_position?: number
          final_rank?: number | null
          id?: string
          joined_at?: string
          left_at?: string | null
          score?: number
          session_id?: string
          status?: Database["public"]["Enums"]["live_participant_status"]
          team_number?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_session_questions: {
        Row: {
          chapter_id: string | null
          closed_at: string | null
          correct_option_id: string
          deadline_at: string | null
          explanation: string | null
          id: string
          opened_at: string | null
          position: number
          prompt: string
          public_options: Json
          question_stable_code: string
          question_version: number
          section_id: string | null
          session_id: string
        }
        Insert: {
          chapter_id?: string | null
          closed_at?: string | null
          correct_option_id: string
          deadline_at?: string | null
          explanation?: string | null
          id?: string
          opened_at?: string | null
          position: number
          prompt: string
          public_options: Json
          question_stable_code: string
          question_version: number
          section_id?: string | null
          session_id: string
        }
        Update: {
          chapter_id?: string | null
          closed_at?: string | null
          correct_option_id?: string
          deadline_at?: string | null
          explanation?: string | null
          id?: string
          opened_at?: string | null
          position?: number
          prompt?: string
          public_options?: Json
          question_stable_code?: string
          question_version?: number
          section_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_session_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_session_questions_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_session_questions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          assignment_id: string | null
          cancelled_at: string | null
          classroom_id: string
          completed_at: string | null
          created_at: string
          current_position: number
          host_teacher_id: string
          id: string
          join_code_hash: string
          join_code_version: number
          live_activity_id: string
          mode: string
          opened_at: string | null
          paused_remaining_ms: number | null
          question_count: number
          rules_version: string
          state: Database["public"]["Enums"]["live_session_state"]
          state_version: number
          team_count: number | null
          updated_at: string
        }
        Insert: {
          assignment_id?: string | null
          cancelled_at?: string | null
          classroom_id: string
          completed_at?: string | null
          created_at?: string
          current_position?: number
          host_teacher_id: string
          id?: string
          join_code_hash: string
          join_code_version?: number
          live_activity_id: string
          mode?: string
          opened_at?: string | null
          paused_remaining_ms?: number | null
          question_count?: number
          rules_version?: string
          state?: Database["public"]["Enums"]["live_session_state"]
          state_version?: number
          team_count?: number | null
          updated_at?: string
        }
        Update: {
          assignment_id?: string | null
          cancelled_at?: string | null
          classroom_id?: string
          completed_at?: string | null
          created_at?: string
          current_position?: number
          host_teacher_id?: string
          id?: string
          join_code_hash?: string
          join_code_version?: number
          live_activity_id?: string
          mode?: string
          opened_at?: string | null
          paused_remaining_ms?: number | null
          question_count?: number
          rules_version?: string
          state?: Database["public"]["Enums"]["live_session_state"]
          state_version?: number
          team_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_host_teacher_id_fkey"
            columns: ["host_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_live_activity_id_fkey"
            columns: ["live_activity_id"]
            isOneToOne: false
            referencedRelation: "live_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      mastery_attempts: {
        Row: {
          attempt_number: number
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          selected_option_id: string
          session_id: string
        }
        Insert: {
          attempt_number: number
          created_at?: string
          id?: string
          is_correct: boolean
          question_id: string
          selected_option_id: string
          session_id: string
        }
        Update: {
          attempt_number?: number
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          selected_option_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastery_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_attempts_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_attempts_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "mastery_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      mastery_hint_events: {
        Row: {
          created_at: string
          hint_level: number
          id: string
          question_id: string
          session_id: string
        }
        Insert: {
          created_at?: string
          hint_level: number
          id?: string
          question_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          hint_level?: number
          id?: string
          question_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastery_hint_events_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_hint_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "mastery_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      mastery_sessions: {
        Row: {
          chapter_id: string
          completed_at: string | null
          created_at: string
          id: string
          position: number
          question_ids: string[]
          question_versions: number[]
          rules_version: string
          status: string
          user_id: string
        }
        Insert: {
          chapter_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          position?: number
          question_ids: string[]
          question_versions: number[]
          rules_version?: string
          status?: string
          user_id: string
        }
        Update: {
          chapter_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          position?: number
          question_ids?: string[]
          question_versions?: number[]
          rules_version?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastery_sessions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mistake_items: {
        Row: {
          first_wrong_at: string
          id: string
          last_event_at: string
          origin_answer_id: string | null
          origin_live_answer_id: string | null
          question_id: string
          question_version: number
          status: Database["public"]["Enums"]["mistake_status"]
          user_id: string
        }
        Insert: {
          first_wrong_at?: string
          id?: string
          last_event_at?: string
          origin_answer_id?: string | null
          origin_live_answer_id?: string | null
          question_id: string
          question_version: number
          status?: Database["public"]["Enums"]["mistake_status"]
          user_id: string
        }
        Update: {
          first_wrong_at?: string
          id?: string
          last_event_at?: string
          origin_answer_id?: string | null
          origin_live_answer_id?: string | null
          question_id?: string
          question_version?: number
          status?: Database["public"]["Enums"]["mistake_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mistake_items_origin_answer_id_fkey"
            columns: ["origin_answer_id"]
            isOneToOne: false
            referencedRelation: "quiz_answers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mistake_items_origin_live_answer_id_fkey"
            columns: ["origin_live_answer_id"]
            isOneToOne: false
            referencedRelation: "live_answers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mistake_items_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mistake_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active_blook_id: string
          active_frame_id: string
          contact_email: string | null
          created_at: string
          display_name: string
          full_name: string | null
          id: string
          login_account: string | null
          reduced_motion: boolean
          role: Database["public"]["Enums"]["app_role"]
          timezone: string
          updated_at: string
        }
        Insert: {
          active_blook_id: string
          active_frame_id: string
          contact_email?: string | null
          created_at?: string
          display_name: string
          full_name?: string | null
          id: string
          login_account?: string | null
          reduced_motion?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          timezone?: string
          updated_at?: string
        }
        Update: {
          active_blook_id?: string
          active_frame_id?: string
          contact_email?: string | null
          created_at?: string
          display_name?: string
          full_name?: string | null
          id?: string
          login_account?: string | null
          reduced_motion?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_active_blook_id_fkey"
            columns: ["active_blook_id"]
            isOneToOne: false
            referencedRelation: "blooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_active_frame_id_fkey"
            columns: ["active_frame_id"]
            isOneToOne: false
            referencedRelation: "avatar_frames"
            referencedColumns: ["id"]
          },
        ]
      }
      question_hints: {
        Row: {
          content: string
          created_at: string
          hint_level: number
          id: string
          question_id: string
          question_version: number
        }
        Insert: {
          content: string
          created_at?: string
          hint_level: number
          id?: string
          question_id: string
          question_version: number
        }
        Update: {
          content?: string
          created_at?: string
          hint_level?: number
          id?: string
          question_id?: string
          question_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_hints_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      question_options: {
        Row: {
          id: string
          is_correct: boolean
          option_key: string
          option_text: string
          question_id: string
          sort_order: number
        }
        Insert: {
          id?: string
          is_correct?: boolean
          option_key: string
          option_text: string
          question_id: string
          sort_order: number
        }
        Update: {
          id?: string
          is_correct?: boolean
          option_key?: string
          option_text?: string
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          bank_id: string | null
          bank_kind: string
          created_at: string
          created_by: string | null
          duration_seconds: number
          explanation: string
          id: string
          prompt: string
          question_type: Database["public"]["Enums"]["question_type"]
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          subtopic_id: string
          updated_at: string
          version: number
        }
        Insert: {
          bank_id?: string | null
          bank_kind?: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number
          explanation: string
          id?: string
          prompt: string
          question_type?: Database["public"]["Enums"]["question_type"]
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          subtopic_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          bank_id?: string | null
          bank_kind?: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number
          explanation?: string
          id?: string
          prompt?: string
          question_type?: Database["public"]["Enums"]["question_type"]
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          subtopic_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "questions_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "assessment_banks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_subtopic_id_fkey"
            columns: ["subtopic_id"]
            isOneToOne: false
            referencedRelation: "subtopics"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_answers: {
        Row: {
          answer_status: Database["public"]["Enums"]["quiz_answer_status"]
          answered_at: string
          correct_option_id: string
          id: string
          idempotency_key: string
          provisional_tokens: number
          provisional_xp: number
          response_ms: number
          score_delta: number
          selected_option_id: string | null
          session_id: string
          session_question_id: string
          user_id: string
        }
        Insert: {
          answer_status: Database["public"]["Enums"]["quiz_answer_status"]
          answered_at?: string
          correct_option_id: string
          id?: string
          idempotency_key: string
          provisional_tokens?: number
          provisional_xp?: number
          response_ms: number
          score_delta: number
          selected_option_id?: string | null
          session_id: string
          session_question_id: string
          user_id: string
        }
        Update: {
          answer_status?: Database["public"]["Enums"]["quiz_answer_status"]
          answered_at?: string
          correct_option_id?: string
          id?: string
          idempotency_key?: string
          provisional_tokens?: number
          provisional_xp?: number
          response_ms?: number
          score_delta?: number
          selected_option_id?: string | null
          session_id?: string
          session_question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "quiz_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_session_question_id_fkey"
            columns: ["session_question_id"]
            isOneToOne: true
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_question_id"]
          },
          {
            foreignKeyName: "quiz_answers_session_question_id_fkey"
            columns: ["session_question_id"]
            isOneToOne: true
            referencedRelation: "quiz_session_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_session_questions: {
        Row: {
          correct_option_id: string
          deadline_at: string | null
          explanation: string
          frozen_options: Json
          id: string
          position: number
          prompt: string
          question_id: string
          question_stable_code: string
          question_version: number
          session_id: string
          started_at: string | null
        }
        Insert: {
          correct_option_id: string
          deadline_at?: string | null
          explanation: string
          frozen_options: Json
          id?: string
          position: number
          prompt: string
          question_id: string
          question_stable_code: string
          question_version: number
          session_id: string
          started_at?: string | null
        }
        Update: {
          correct_option_id?: string
          deadline_at?: string | null
          explanation?: string
          frozen_options?: Json
          id?: string
          position?: number
          prompt?: string
          question_id?: string
          question_stable_code?: string
          question_version?: number
          session_id?: string
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_session_questions_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_session_questions_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_session_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_session_questions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "quiz_session_questions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_sessions: {
        Row: {
          abandoned_at: string | null
          answered_count: number
          assignment_attempt_id: string | null
          chapter_progression_fingerprint: string | null
          chapter_progression_id: string | null
          chapter_title: string
          classroom_id: string | null
          client_request_id: string
          completed_at: string | null
          correct_count: number
          game_rules_version: string
          id: string
          purpose: Database["public"]["Enums"]["quiz_session_purpose"]
          question_count: number
          reward_rate_percent: number
          started_at: string
          status: Database["public"]["Enums"]["quiz_session_status"]
          template_id: string
          tokens_awarded: number
          total_score: number
          user_id: string
          xp_awarded: number
        }
        Insert: {
          abandoned_at?: string | null
          answered_count?: number
          assignment_attempt_id?: string | null
          chapter_progression_fingerprint?: string | null
          chapter_progression_id?: string | null
          chapter_title: string
          classroom_id?: string | null
          client_request_id: string
          completed_at?: string | null
          correct_count?: number
          game_rules_version?: string
          id?: string
          purpose?: Database["public"]["Enums"]["quiz_session_purpose"]
          question_count: number
          reward_rate_percent?: number
          started_at?: string
          status?: Database["public"]["Enums"]["quiz_session_status"]
          template_id: string
          tokens_awarded?: number
          total_score?: number
          user_id: string
          xp_awarded?: number
        }
        Update: {
          abandoned_at?: string | null
          answered_count?: number
          assignment_attempt_id?: string | null
          chapter_progression_fingerprint?: string | null
          chapter_progression_id?: string | null
          chapter_title?: string
          classroom_id?: string | null
          client_request_id?: string
          completed_at?: string | null
          correct_count?: number
          game_rules_version?: string
          id?: string
          purpose?: Database["public"]["Enums"]["quiz_session_purpose"]
          question_count?: number
          reward_rate_percent?: number
          started_at?: string
          status?: Database["public"]["Enums"]["quiz_session_status"]
          template_id?: string
          tokens_awarded?: number
          total_score?: number
          user_id?: string
          xp_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_sessions_assignment_attempt_id_fkey"
            columns: ["assignment_attempt_id"]
            isOneToOne: false
            referencedRelation: "assignment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_sessions_chapter_progression_id_fkey"
            columns: ["chapter_progression_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_sessions_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_sessions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "quiz_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_templates: {
        Row: {
          chapter_id: string
          created_at: string
          id: string
          question_count: number
          section_id: string | null
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          id?: string
          question_count?: number
          section_id?: string | null
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          id?: string
          question_count?: number
          section_id?: string | null
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_templates_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_templates_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      remediation_attempts: {
        Row: {
          answer_id: string
          created_at: string
          id: string
          mistake_item_id: string
          result: Database["public"]["Enums"]["remediation_result"]
          session_id: string
          user_id: string
        }
        Insert: {
          answer_id: string
          created_at?: string
          id?: string
          mistake_item_id: string
          result: Database["public"]["Enums"]["remediation_result"]
          session_id: string
          user_id: string
        }
        Update: {
          answer_id?: string
          created_at?: string
          id?: string
          mistake_item_id?: string
          result?: Database["public"]["Enums"]["remediation_result"]
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "remediation_attempts_answer_id_fkey"
            columns: ["answer_id"]
            isOneToOne: false
            referencedRelation: "quiz_answers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_attempts_mistake_item_id_fkey"
            columns: ["mistake_item_id"]
            isOneToOne: false
            referencedRelation: "mistake_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_session_question_state"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "remediation_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_card_media: {
        Row: {
          alt_text: string
          asset_path: string
          card_version: number
          id: string
          manifest_id: string | null
          review_card_id: string
          semantic_role: string | null
          sort_order: number
        }
        Insert: {
          alt_text: string
          asset_path: string
          card_version: number
          id?: string
          manifest_id?: string | null
          review_card_id: string
          semantic_role?: string | null
          sort_order: number
        }
        Update: {
          alt_text?: string
          asset_path?: string
          card_version?: number
          id?: string
          manifest_id?: string | null
          review_card_id?: string
          semantic_role?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "review_card_media_manifest_id_fkey"
            columns: ["manifest_id"]
            isOneToOne: false
            referencedRelation: "content_media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_card_media_review_card_id_fkey"
            columns: ["review_card_id"]
            isOneToOne: false
            referencedRelation: "review_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      review_cards: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          group_label: string
          id: string
          requires_recompletion: boolean
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          subtopic_id: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          group_label?: string
          id?: string
          requires_recompletion?: boolean
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          subtopic_id: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          group_label?: string
          id?: string
          requires_recompletion?: boolean
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          subtopic_id?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "review_cards_subtopic_id_fkey"
            columns: ["subtopic_id"]
            isOneToOne: false
            referencedRelation: "subtopics"
            referencedColumns: ["id"]
          },
        ]
      }
      review_progress: {
        Row: {
          card_version: number
          completed_at: string
          id: string
          request_id: string
          review_card_id: string
          rules_version: string
          user_id: string
        }
        Insert: {
          card_version: number
          completed_at?: string
          id?: string
          request_id: string
          review_card_id: string
          rules_version?: string
          user_id: string
        }
        Update: {
          card_version?: number
          completed_at?: string
          id?: string
          request_id?: string
          review_card_id?: string
          rules_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_progress_review_card_id_fkey"
            columns: ["review_card_id"]
            isOneToOne: false
            referencedRelation: "review_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sections: {
        Row: {
          chapter_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          chapter_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          chapter_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "sections_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      student_chapter_unlocks: {
        Row: {
          chapter_id: string
          rules_version: string
          source_chapter_id: string | null
          unlocked_at: string
          user_id: string
        }
        Insert: {
          chapter_id: string
          rules_version?: string
          source_chapter_id?: string | null
          unlocked_at?: string
          user_id: string
        }
        Update: {
          chapter_id?: string
          rules_version?: string
          source_chapter_id?: string | null
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_chapter_unlocks_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_chapter_unlocks_source_chapter_id_fkey"
            columns: ["source_chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_chapter_unlocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_registration_claims: {
        Row: {
          created_at: string
          lease_expires_at: string | null
          lease_token: string | null
          state: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          lease_expires_at?: string | null
          lease_token?: string | null
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          lease_expires_at?: string | null
          lease_token?: string | null
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_registration_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subtopics: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          section_id: string
          sort_order: number
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          section_id: string
          sort_order?: number
          stable_code: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          section_id?: string
          sort_order?: number
          stable_code?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "subtopics_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blooks: {
        Row: {
          acquired_at: string
          blook_id: string
          source: string
          user_id: string
        }
        Insert: {
          acquired_at?: string
          blook_id: string
          source: string
          user_id: string
        }
        Update: {
          acquired_at?: string
          blook_id?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blooks_blook_id_fkey"
            columns: ["blook_id"]
            isOneToOne: false
            referencedRelation: "blooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blooks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_frames: {
        Row: {
          acquired_at: string
          frame_id: string
          source: string
          user_id: string
        }
        Insert: {
          acquired_at?: string
          frame_id: string
          source: string
          user_id: string
        }
        Update: {
          acquired_at?: string
          frame_id?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_frames_frame_id_fkey"
            columns: ["frame_id"]
            isOneToOne: false
            referencedRelation: "avatar_frames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_frames_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          source_id: string
          source_type: Database["public"]["Enums"]["economy_source_type"]
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          source_id: string
          source_type: Database["public"]["Enums"]["economy_source_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          source_id?: string
          source_type?: Database["public"]["Enums"]["economy_source_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          created_at: string
          token_balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          token_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          token_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          source_id: string
          source_type: Database["public"]["Enums"]["economy_source_type"]
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          source_id: string
          source_type: Database["public"]["Enums"]["economy_source_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          source_id?: string
          source_type?: Database["public"]["Enums"]["economy_source_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xp_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      question_options_public: {
        Row: {
          id: string | null
          option_key: string | null
          option_text: string | null
          question_id: string | null
          sort_order: number | null
        }
        Insert: {
          id?: string | null
          option_key?: string | null
          option_text?: string | null
          question_id?: string | null
          sort_order?: number | null
        }
        Update: {
          id?: string | null
          option_key?: string | null
          option_text?: string | null
          question_id?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "question_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_session_question_state: {
        Row: {
          answer_status:
            | Database["public"]["Enums"]["quiz_answer_status"]
            | null
          answered_count: number | null
          challenge_kind: string | null
          chapter_sort_order: number | null
          chapter_title: string | null
          completed_at: string | null
          correct_count: number | null
          correct_option_id: string | null
          deadline_at: string | null
          explanation: string | null
          game_rules_version: string | null
          options: Json | null
          position: number | null
          prompt: string | null
          question_count: number | null
          question_stable_code: string | null
          question_version: number | null
          response_ms: number | null
          reward_rate_percent: number | null
          score_delta: number | null
          section_sort_order: number | null
          section_title: string | null
          selected_option_id: string | null
          session_id: string | null
          session_question_id: string | null
          session_started_at: string | null
          session_status:
            | Database["public"]["Enums"]["quiz_session_status"]
            | null
          started_at: string | null
          template_id: string | null
          tokens_awarded: number | null
          total_score: number | null
          xp_awarded: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "question_options_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_sessions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "quiz_templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      abandon_quiz_session: { Args: { session_id: string }; Returns: Json }
      accept_admin_invitation: { Args: { p_token: string }; Returns: Json }
      achievement_metric_value: {
        Args: {
          target_rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          target_user_id: string
        }
        Returns: number
      }
      activate_course_sequential: {
        Args: { p_course_id: string }
        Returns: Json
      }
      activate_next_quiz_question: {
        Args: { session_id: string }
        Returns: Json
      }
      admin_abort_content_media_upload: {
        Args: { p_request_id: string; p_run_id: string }
        Returns: Json
      }
      admin_archive_content: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_expected_version: number
          p_reason: string
          p_request_id: string
        }
        Returns: Json
      }
      admin_begin_content_import_upload: {
        Args: {
          p_request_id: string
          p_source_bytes: number
          p_source_filename: string
          p_source_mime_type: string
        }
        Returns: Json
      }
      admin_begin_content_media_upload: {
        Args: {
          p_request_id: string
          p_semantic_role: string
          p_source_bytes: number
          p_source_filename: string
          p_source_mime_type: string
        }
        Returns: Json
      }
      admin_claim_content_import_upload: {
        Args: { p_request_id: string; p_run_id: string }
        Returns: Json
      }
      admin_claim_content_media_upload: {
        Args: { p_request_id: string; p_run_id: string }
        Returns: Json
      }
      admin_commit_content_import_v2: {
        Args: {
          p_confirm_warnings: boolean
          p_request_id: string
          p_run_id: string
        }
        Returns: Json
      }
      admin_delete_content_draft: {
        Args: {
          p_draft_id: string
          p_expected_revision: number
          p_request_id: string
        }
        Returns: Json
      }
      admin_get_resource_detail:
        | {
            Args: { p_domain: string; p_resource: string; p_row_id: string }
            Returns: Json
          }
        | {
            Args: { p_domain: string; p_resource: string; p_row_key: Json }
            Returns: Json
          }
        | {
            Args: { p_domain: string; p_resource: string; p_row_token: string }
            Returns: Json
          }
      admin_get_teacher: { Args: { p_teacher_id: string }; Returns: Json }
      admin_get_teacher_operation: {
        Args: { p_command_name: string; p_idempotency_key: string }
        Returns: Json
      }
      admin_health_summary: { Args: never; Returns: Json }
      admin_internal_access_page: {
        Args: {
          p_cursor?: string
          p_direction: string
          p_id_column: string
          p_resource: string
        }
        Returns: Json
      }
      admin_internal_append_audit: {
        Args: {
          p_action: string
          p_actor_principal_id: string
          p_actor_type: Database["public"]["Enums"]["admin_actor_type"]
          p_admin_session_id: string
          p_auth_session_id: string
          p_before_after?: Json
          p_compensates_event_id?: string
          p_correlation_id?: string
          p_mfa_age_seconds?: number
          p_reason_or_purpose?: string
          p_result: string
          p_runbook_operation_id?: string
          p_target_principal_id: string
          p_target_type: string
        }
        Returns: string
      }
      admin_internal_authorize: { Args: never; Returns: Json }
      admin_internal_base64url_encode: {
        Args: { p_bytes: string }
        Returns: string
      }
      admin_internal_canonical_hash: {
        Args: { p_fields: Json }
        Returns: string
      }
      admin_internal_catalog_projection: {
        Args: { p_resource: string; p_surface: string }
        Returns: string
      }
      admin_internal_command_deny: {
        Args: {
          p_code: string
          p_command_name: string
          p_mfa_age_seconds?: number
          p_reason_or_purpose: string
          p_target_principal_id: string
        }
        Returns: Json
      }
      admin_internal_complete_reset_step2: {
        Args: { p_claim_token: string; p_operation_id: string }
        Returns: Json
      }
      admin_internal_complete_reset_step3: {
        Args: { p_claim_token: string; p_operation_id: string }
        Returns: Json
      }
      admin_internal_decode_row_key: {
        Args: { p_token: string }
        Returns: Json
      }
      admin_internal_denial_envelope: {
        Args: { p_code: string; p_request_id: string }
        Returns: Json
      }
      admin_internal_denial_message: {
        Args: { p_code: string }
        Returns: string
      }
      admin_internal_denial_retryable: {
        Args: { p_code: string }
        Returns: boolean
      }
      admin_internal_deny: {
        Args: {
          p_action: string
          p_actor_principal_id: string
          p_actor_type: Database["public"]["Enums"]["admin_actor_type"]
          p_admin_session_id: string
          p_auth_session_id: string
          p_code: string
          p_mfa_age_seconds?: number
          p_reason_or_purpose?: string
          p_resource_key: string
          p_target_principal_id: string
          p_target_type: string
        }
        Returns: Json
      }
      admin_internal_encode_row_key: {
        Args: { p_key_columns: string[]; p_row: Json }
        Returns: string
      }
      admin_internal_execute_command: {
        Args: {
          p_command_name: string
          p_idempotency_key: string
          p_receipt_id: string
          p_request_hash: string
          p_requires_fresh_totp: boolean
        }
        Returns: Json
      }
      admin_internal_finalize_command: {
        Args: {
          p_before_after: Json
          p_command_name: string
          p_gate: Json
          p_idempotency_key: string
          p_reason_or_purpose: string
          p_receipt_id: string
          p_request_hash: string
          p_result: Json
          p_target_principal_id: string
        }
        Returns: Json
      }
      admin_internal_isolate_factor: {
        Args: {
          p_actor_type: Database["public"]["Enums"]["admin_actor_type"]
          p_admin_user_id: string
          p_correlation_id: string
          p_runbook_operation_id: string
        }
        Returns: Json
      }
      admin_internal_key_columns: {
        Args: { p_resource: string }
        Returns: string[]
      }
      admin_internal_lifecycle_lock: { Args: never; Returns: undefined }
      admin_internal_list_binding: {
        Args: {
          p_domain: string
          p_filters: Json
          p_resource: string
          p_sort_column: string
        }
        Returns: string
      }
      admin_internal_mask: {
        Args: { p_strategy: string; p_value: string }
        Returns: string
      }
      admin_internal_record_denial: {
        Args: { p_resource_key: string; p_safe_reason_code: string }
        Returns: undefined
      }
      admin_internal_reveal_field_with_key: {
        Args: {
          p_audit_locator: Json
          p_column: string
          p_domain: string
          p_idempotency_key: string
          p_purpose: string
          p_receipt_id: string
          p_request_hash: string
          p_resource: string
          p_row_key: Json
        }
        Returns: Json
      }
      admin_internal_service_deny: {
        Args: {
          p_action: string
          p_actor_principal_id: string
          p_actor_type: Database["public"]["Enums"]["admin_actor_type"]
          p_code: string
          p_correlation_id?: string
          p_resource_key: string
          p_runbook_operation_id?: string
          p_target_principal_id: string
          p_target_type: string
        }
        Returns: Json
      }
      admin_list_admins: { Args: { p_cursor?: string }; Returns: Json }
      admin_list_content_catalog: { Args: never; Returns: Json }
      admin_list_content_history: {
        Args: { p_entity_id: string; p_entity_type: string }
        Returns: Json
      }
      admin_list_content_scope: {
        Args: { p_chapter_id: string }
        Returns: Json
      }
      admin_list_invitations: { Args: { p_cursor?: string }; Returns: Json }
      admin_list_resource: {
        Args: {
          p_cursor?: string
          p_domain: string
          p_filters?: Json
          p_resource: string
          p_sort?: Json
        }
        Returns: Json
      }
      admin_list_sessions: { Args: { p_cursor?: string }; Returns: Json }
      admin_list_teachers: {
        Args: { p_cursor?: string; p_search?: string; p_state?: string }
        Returns: Json
      }
      admin_platform_health: { Args: never; Returns: Json }
      admin_preview_content_archive: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_expected_version: number
        }
        Returns: Json
      }
      admin_preview_content_draft: {
        Args: { p_draft_id: string; p_expected_revision: number }
        Returns: Json
      }
      admin_preview_content_import_v2: {
        Args: {
          p_items: Json
          p_request_id: string
          p_source_filename: string
          p_source_sha256: string
        }
        Returns: Json
      }
      admin_preview_content_publication: {
        Args: {
          p_change_classification?: string
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: Json
      }
      admin_publish_content_draft: {
        Args: {
          p_change_classification?: string
          p_draft_id: string
          p_expected_revision: number
          p_reason: string
          p_request_id: string
        }
        Returns: Json
      }
      admin_query_audit: {
        Args: {
          p_action?: string
          p_actor_principal_id?: string
          p_cursor?: string
          p_from?: string
          p_result?: string
          p_target_type?: string
          p_to?: string
        }
        Returns: Json
      }
      admin_read_content_editor_state: {
        Args: { p_draft_id: string; p_entity_id: string; p_entity_type: string }
        Returns: Json
      }
      admin_reveal_field:
        | {
            Args: {
              p_column: string
              p_domain: string
              p_idempotency_key: string
              p_purpose: string
              p_receipt_id: string
              p_resource: string
              p_row_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_column: string
              p_domain: string
              p_idempotency_key: string
              p_purpose: string
              p_receipt_id: string
              p_resource: string
              p_row_key: Json
            }
            Returns: Json
          }
        | {
            Args: {
              p_column: string
              p_domain: string
              p_idempotency_key: string
              p_purpose: string
              p_receipt_id: string
              p_resource: string
              p_row_token: string
            }
            Returns: Json
          }
      admin_rollback_content: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_expected_version: number
          p_reason: string
          p_request_id: string
          p_target_version: number
        }
        Returns: Json
      }
      admin_save_content_draft: {
        Args: {
          p_draft_id: string
          p_entity_id: string
          p_entity_type: string
          p_expected_revision: number
          p_payload: Json
          p_request_id: string
          p_source: string
          p_stable_code: string
        }
        Returns: Json
      }
      admin_touch_session_activity: { Args: never; Returns: Json }
      admin_validate_content_draft: {
        Args: { p_draft_id: string; p_expected_revision: number }
        Returns: Json
      }
      advance_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      apply_question_payload: {
        Args: { p_payload: Json; p_question_id: string }
        Returns: string
      }
      apply_review_card_payload: {
        Args: { p_card_id: string; p_payload: Json; p_target_version: number }
        Returns: string
      }
      archive_question: {
        Args: { p_question_id: string; p_request_id: string }
        Returns: Json
      }
      archive_review_card: {
        Args: { p_card_id: string; p_request_id: string }
        Returns: Json
      }
      assert_content_teacher: { Args: never; Returns: string }
      assert_safe_content_text: {
        Args: { p_value: string }
        Returns: undefined
      }
      assert_student_chapter_access: {
        Args: { p_chapter_id: string }
        Returns: undefined
      }
      build_assignment_attempt_payload: {
        Args: { target_attempt_id: string }
        Returns: Json
      }
      build_quiz_answer_result: {
        Args: { target_answer_id: string }
        Returns: Json
      }
      build_quiz_session_payload: {
        Args: { target_session_id: string }
        Returns: Json
      }
      cancel_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      chapter_access_blockers: { Args: { p_chapter_id: string }; Returns: Json }
      chapter_challenge_fingerprint: {
        Args: { p_template_id: string }
        Returns: string
      }
      chapter_challenge_progress_for: {
        Args: { p_chapter_id: string; p_user_id: string }
        Returns: {
          best_qualifying_percentage: number
          status: string
        }[]
      }
      chapter_content_is_available: {
        Args: { p_chapter_id: string }
        Returns: boolean
      }
      claim_student_registration: {
        Args: { p_attempt_id: string }
        Returns: string
      }
      cleanup_hosted_admin_fixtures: {
        Args: {
          p_admin_command_authorization_ids: string[]
          p_admin_command_execution_ids: string[]
          p_admin_invitation_ids: string[]
          p_admin_principal_auth_user_ids: string[]
          p_admin_principal_ids: string[]
          p_admin_security_operation_ids: string[]
          p_admin_session_ids: string[]
          p_auth_user_ids: string[]
          p_auth_user_labels: string[]
          p_cleanup_operation_id: string
          p_expected_migration_head: string
          p_expected_migration_ledger_sha256: string
          p_profile_ids: string[]
          p_project_ref: string
          p_run_id: string
          p_teacher_account_operation_ids: string[]
        }
        Returns: Json
      }
      close_admin_identity_session: {
        Args: { p_revoke_reason: string; p_session_id: string }
        Returns: boolean
      }
      close_live_question: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      commit_content_import: {
        Args: {
          p_dry_run?: boolean
          p_filename: string
          p_request_id: string
          p_rows: Json
        }
        Returns: Json
      }
      complete_review_card: {
        Args: { p_request_id: string; p_review_card_id: string }
        Returns: Json
      }
      complete_student_registration_claim: {
        Args: { p_attempt_id: string }
        Returns: undefined
      }
      create_admin_identity_session: {
        Args: {
          p_admin_user_id: string
          p_auth_session_id: string
          p_bound_factor_id: string
          p_correlation_id: string
          p_device_summary: string
        }
        Returns: string
      }
      create_assignment: {
        Args: {
          p_activity_reference: string
          p_activity_type: Database["public"]["Enums"]["assignment_activity_type"]
          p_attempt_limit: number
          p_available_from: string
          p_classroom_id: string
          p_deadline_at: string
          p_passing_threshold: number
          p_title: string
        }
        Returns: Json
      }
      create_classroom: {
        Args: { p_name: string }
        Returns: {
          classroom_id: string
          classroom_name: string
          join_code: string
          join_code_version: number
        }[]
      }
      create_live_activity: {
        Args: {
          p_question_display?: string
          p_question_time_limit_seconds?: number
          p_quiz_template_id: string
          p_section_id?: string
          p_title: string
        }
        Returns: Json
      }
      create_live_session: {
        Args: {
          p_assignment_id?: string
          p_classroom_id: string
          p_live_activity_id: string
          p_mode?: string
          p_team_count?: number
        }
        Returns: Json
      }
      create_quiz_session: {
        Args: { client_request_id: string; template_id: string }
        Returns: Json
      }
      create_teacher_account: {
        Args: {
          p_contact_email: string
          p_full_name: string
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
        }
        Returns: Json
      }
      current_user_owns_classroom: {
        Args: { p_classroom_id: string }
        Returns: boolean
      }
      deactivate_admin: {
        Args: {
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_target_principal_id: string
        }
        Returns: Json
      }
      ensure_import_subtopic: {
        Args: { p_chapter: string; p_section_label: string }
        Returns: string
      }
      equip_blook: { Args: { blook_id: string }; Returns: Json }
      equip_frame: { Args: { frame_id: string }; Returns: Json }
      evaluate_achievements: {
        Args: {
          event_source_id: string
          event_source_type: Database["public"]["Enums"]["achievement_source_type"]
          target_user_id: string
        }
        Returns: Json
      }
      finalize_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      finalize_quiz_session: { Args: { session_id: string }; Returns: Json }
      generate_live_join_code: { Args: never; Returns: Record<string, unknown> }
      generate_short_classroom_join_code: {
        Args: never
        Returns: {
          display_code: string
          normalized_code: string
        }[]
      }
      get_accessible_chapter_review: {
        Args: { p_chapter_id: string }
        Returns: Json
      }
      get_admin_session_state: { Args: never; Returns: Json }
      get_classroom_leaderboard: {
        Args: { p_classroom_id: string }
        Returns: Json
      }
      get_classroom_progress: {
        Args: { p_classroom_id: string }
        Returns: {
          chapter_id: string
          display_name: string
          mastery: number
          rules_version: string
          status: string
          user_id: string
        }[]
      }
      get_learning_progress: {
        Args: { p_chapter_id?: string }
        Returns: {
          accuracy: number
          chapter_id: string
          coverage: number
          mastery: number
          review_completed: number
          review_total: number
          rules_version: string
          scope: string
          status: string
          subtopic_id: string
        }[]
      }
      get_live_session_state: { Args: { p_session_id: string }; Returns: Json }
      get_mastery_hint: {
        Args: { p_hint_level: number; p_session_id: string }
        Returns: Json
      }
      get_mastery_state: { Args: { p_session_id: string }; Returns: Json }
      get_my_achievement_catalog: { Args: never; Returns: Json }
      get_my_blook_inventory: { Args: never; Returns: Json }
      get_my_economy_summary: { Args: never; Returns: Json }
      get_my_frame_inventory: { Args: never; Returns: Json }
      get_review_completion: {
        Args: { p_chapter_id?: string }
        Returns: {
          chapter_id: string
          completed_count: number
          subtopic_id: string
          total_count: number
        }[]
      }
      get_student_chapter_map: { Args: never; Returns: Json }
      get_student_chapter_review_snapshot: {
        Args: { p_chapter_id: string }
        Returns: Json
      }
      grant_next_chapter_if_completed: {
        Args: { p_source_chapter_id: string; p_user_id: string }
        Returns: undefined
      }
      is_active_classroom_member: {
        Args: { p_classroom_id: string; p_user_id: string }
        Returns: boolean
      }
      is_active_live_participant: {
        Args: { p_session_id: string }
        Returns: boolean
      }
      is_assignment_owner: {
        Args: { p_assignment_id: string }
        Returns: boolean
      }
      is_assignment_target: {
        Args: { p_assignment_id: string }
        Returns: boolean
      }
      is_live_session_host: { Args: { p_session_id: string }; Returns: boolean }
      issue_admin_invitation: {
        Args: {
          p_idempotency_key: string
          p_invited_email: string
          p_reason: string
          p_receipt_id: string
        }
        Returns: Json
      }
      join_classroom: {
        Args: { p_join_code: string; p_request_id: string }
        Returns: {
          classroom_id: string
          classroom_name: string
          joined_at: string
          membership_status: Database["public"]["Enums"]["classroom_member_status"]
        }[]
      }
      join_live_session: {
        Args: { p_join_code: string; p_request_id: string }
        Returns: Json
      }
      learning_progress_for: {
        Args: { p_chapter_id?: string; p_user_id: string }
        Returns: {
          accuracy: number
          chapter_id: string
          coverage: number
          mastery: number
          question_answered: number
          question_correct: number
          question_total: number
          review_completed: number
          review_total: number
          rules_version: string
          scope: string
          status: string
          subtopic_id: string
        }[]
      }
      list_classroom_assignments: {
        Args: { p_classroom_id: string }
        Returns: {
          activity_type: Database["public"]["Enums"]["assignment_activity_type"]
          assignment_id: string
          attempt_limit: number
          available_from: string
          completed_count: number
          created_at: string
          deadline_at: string
          passing_threshold: number
          status: Database["public"]["Enums"]["assignment_status"]
          target_count: number
          title: string
          updated_at: string
        }[]
      }
      list_live_section_options: { Args: never; Returns: Json }
      list_my_assignments: {
        Args: never
        Returns: {
          assignment_id: string
          attempt_limit: number
          attempts_used: number
          available_from: string
          classroom_id: string
          classroom_name: string
          deadline_at: string
          latest_attempt_status: Database["public"]["Enums"]["assignment_attempt_status"]
          latest_passed: boolean
          passing_threshold: number
          status: Database["public"]["Enums"]["assignment_status"]
          title: string
        }[]
      }
      list_my_classrooms: {
        Args: never
        Returns: {
          classroom_id: string
          classroom_name: string
          joined_at: string
          membership_status: Database["public"]["Enums"]["classroom_member_status"]
        }[]
      }
      list_my_mistakes: { Args: never; Returns: Json }
      list_owned_classroom_members: {
        Args: { p_classroom_id: string }
        Returns: {
          active_blook_id: string
          display_name: string
          full_name: string
          joined_at: string
          login_account: string
          member_ref: string
          membership_status: Database["public"]["Enums"]["classroom_member_status"]
        }[]
      }
      list_owned_classrooms: {
        Args: never
        Returns: {
          classroom_id: string
          classroom_name: string
          classroom_status: Database["public"]["Enums"]["classroom_status"]
          created_at: string
          join_code: string
          join_code_version: number
          member_count: number
        }[]
      }
      live_broadcast: {
        Args: { p_payload: Json; p_session_id: string }
        Returns: undefined
      }
      live_close_open_question: {
        Args: { p_session_id: string }
        Returns: Json
      }
      live_completed_payload: {
        Args: {
          target_session: Database["public"]["Tables"]["live_sessions"]["Row"]
        }
        Returns: Json
      }
      live_feedback_snapshot: {
        Args: {
          target_question: Database["public"]["Tables"]["live_session_questions"]["Row"]
          target_session: Database["public"]["Tables"]["live_sessions"]["Row"]
        }
        Returns: Json
      }
      live_my_standing: { Args: { p_session_id: string }; Returns: Json }
      live_open_next_question: {
        Args: { p_next_position: number; p_session_id: string }
        Returns: Json
      }
      live_question_distribution: {
        Args: { p_session_id: string }
        Returns: Json
      }
      live_question_payload: {
        Args: {
          target_question: Database["public"]["Tables"]["live_session_questions"]["Row"]
        }
        Returns: Json
      }
      live_question_student_payload: {
        Args: {
          target_question: Database["public"]["Tables"]["live_session_questions"]["Row"]
        }
        Returns: Json
      }
      live_session_question_display: {
        Args: {
          target_session: Database["public"]["Tables"]["live_sessions"]["Row"]
        }
        Returns: string
      }
      live_session_standings: { Args: { p_session_id: string }; Returns: Json }
      live_team_totals: { Args: { p_session_id: string }; Returns: Json }
      live_topic_session_id: { Args: { p_topic: string }; Returns: string }
      open_live_question: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      pause_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      publish_question: {
        Args: { p_payload?: Json; p_question_id: string; p_request_id?: string }
        Returns: Json
      }
      publish_review_card: {
        Args: { p_card_id: string; p_payload?: Json; p_request_id?: string }
        Returns: Json
      }
      purchase_blook: { Args: { blook_id: string }; Returns: Json }
      purchase_frame: { Args: { frame_id: string }; Returns: Json }
      question_semantic_payload: {
        Args: { p_question_id: string }
        Returns: Json
      }
      quiz_answer_explanation: {
        Args: { p_session_question_id: string }
        Returns: string
      }
      reactivate_admin: {
        Args: {
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_target_principal_id: string
        }
        Returns: Json
      }
      reconcile_admin_security_operation: {
        Args: {
          p_idempotency_key: string
          p_operation_id: string
          p_reason: string
          p_receipt_id: string
        }
        Returns: Json
      }
      reconcile_wallet_cache: {
        Args: { target_user_id: string }
        Returns: number
      }
      record_content_version: {
        Args: {
          p_actor: string
          p_content_id: string
          p_payload: Json
          p_status: Database["public"]["Enums"]["content_status"]
          p_type: Database["public"]["Enums"]["versioned_content_type"]
          p_version: number
        }
        Returns: undefined
      }
      release_student_registration_claim: {
        Args: { p_attempt_id: string }
        Returns: boolean
      }
      reopen_course_progression: {
        Args: { p_course_id: string }
        Returns: Json
      }
      request_question_hint: {
        Args: { p_hint_level: number; p_session_question_id: string }
        Returns: Json
      }
      reset_admin_mfa: {
        Args: {
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_target_principal_id: string
        }
        Returns: Json
      }
      reset_teacher_password: {
        Args: {
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_teacher_id: string
        }
        Returns: Json
      }
      resume_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      review_card_semantic_payload: {
        Args: { p_card_id: string }
        Returns: Json
      }
      review_completion_for: {
        Args: { p_chapter_id?: string; p_user_id: string }
        Returns: {
          chapter_id: string
          completed_count: number
          subtopic_id: string
          total_count: number
        }[]
      }
      revoke_admin_invitation: {
        Args: {
          p_idempotency_key: string
          p_invitation_id: string
          p_reason: string
          p_receipt_id: string
        }
        Returns: Json
      }
      revoke_admin_session: {
        Args: {
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_session_id: string
        }
        Returns: Json
      }
      rotate_classroom_join_code: {
        Args: { p_classroom_id: string }
        Returns: {
          classroom_id: string
          join_code: string
          join_code_version: number
        }[]
      }
      rotate_live_join_code: { Args: { p_session_id: string }; Returns: Json }
      schedule_live_activity: {
        Args: { p_activity_id: string; p_scheduled_for: string }
        Returns: Json
      }
      start_assignment_attempt: {
        Args: { p_assignment_id: string; p_request_id: string }
        Returns: Json
      }
      start_live_session: {
        Args: { p_expected_version: number; p_session_id: string }
        Returns: Json
      }
      start_mastery_session: { Args: { p_chapter_id: string }; Returns: string }
      start_remediation_session: {
        Args: { p_request_id: string; p_subtopic_id: string }
        Returns: Json
      }
      student_can_access_chapter: {
        Args: { p_chapter_id: string }
        Returns: boolean
      }
      student_chapter_completion: {
        Args: { p_chapter_id: string; p_user_id: string }
        Returns: {
          is_complete: boolean
          mastery: number
          progress_status: string
          review_completed: number
          review_total: number
        }[]
      }
      submit_live_answer: {
        Args: {
          p_idempotency_key: string
          p_selected_option_id: string
          p_session_question_id: string
        }
        Returns: Json
      }
      submit_mastery_attempt: {
        Args: { p_option_id: string; p_session_id: string }
        Returns: Json
      }
      submit_quiz_answer: {
        Args: {
          idempotency_key: string
          selected_option_id?: string
          session_question_id: string
        }
        Returns: Json
      }
      svc_admin_begin_teacher_auth_call: {
        Args: {
          p_auth_call_kind: string
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
        }
        Returns: Json
      }
      svc_admin_begin_teacher_create_compensation: {
        Args: {
          p_cleanup_auth_user_id: string
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
          p_safe_code: string
        }
        Returns: Json
      }
      svc_admin_bootstrap_identity: {
        Args: { p_runbook_operation_id: string; p_user_id: string }
        Returns: Json
      }
      svc_admin_canonical_hash_hex: {
        Args: { p_fields: Json }
        Returns: string
      }
      svc_admin_claim_manual_retry: {
        Args: { p_operation_id: string }
        Returns: Json
      }
      svc_admin_claim_teacher_account_execution: {
        Args: { p_expected_operation_type: string; p_operation_id: string }
        Returns: Json
      }
      svc_admin_claim_teacher_reconciliation: {
        Args: { p_expected_operation_type: string; p_operation_id: string }
        Returns: Json
      }
      svc_admin_commit_teacher_profile: {
        Args: {
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
        }
        Returns: Json
      }
      svc_admin_complete_oob_recovery: {
        Args: { p_runbook_operation_id: string; p_target_user_id: string }
        Returns: Json
      }
      svc_admin_complete_reset_step2:
        | { Args: { p_operation_id: string }; Returns: Json }
        | {
            Args: { p_claim_token: string; p_operation_id: string }
            Returns: Json
          }
      svc_admin_complete_reset_step3:
        | { Args: { p_operation_id: string }; Returns: Json }
        | {
            Args: { p_claim_token: string; p_operation_id: string }
            Returns: Json
          }
      svc_admin_complete_teacher_account_operation: {
        Args: {
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
        }
        Returns: Json
      }
      svc_admin_complete_teacher_create_compensation: {
        Args: {
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
          p_safe_code: string
        }
        Returns: Json
      }
      svc_admin_confirm_enrollment: {
        Args: {
          p_admin_user_id: string
          p_operation_id: string
          p_verified_factor_id: string
        }
        Returns: Json
      }
      svc_admin_create_session: {
        Args: {
          p_admin_user_id: string
          p_auth_session_id: string
          p_correlation_id: string
          p_device_summary: string
          p_verified_factor_id: string
        }
        Returns: Json
      }
      svc_admin_isolate_factor_incident: {
        Args: { p_admin_user_id: string; p_correlation_id: string }
        Returns: Json
      }
      svc_admin_isolate_factor_incident_oob: {
        Args: { p_admin_user_id: string; p_runbook_operation_id: string }
        Returns: Json
      }
      svc_admin_issue_command_receipt: {
        Args: {
          p_actor_user_id: string
          p_auth_session_id: string
          p_command_name: string
          p_idempotency_key: string
          p_request_hash: string
          p_requires_fresh_totp: boolean
          p_verified_factor_id: string
        }
        Returns: Json
      }
      svc_admin_list_teacher_reconciliation_candidates: {
        Args: { p_limit?: number }
        Returns: Json
      }
      svc_admin_mark_operation_stuck: {
        Args: { p_operation_id: string }
        Returns: Json
      }
      svc_admin_mark_teacher_auth_applied: {
        Args: {
          p_auth_user_id: string
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
        }
        Returns: Json
      }
      svc_admin_monitor_state: { Args: never; Returns: Json }
      svc_admin_record_edge_denial: {
        Args: {
          p_action: string
          p_admin_user_id: string
          p_code: string
          p_resource_key: string
        }
        Returns: Json
      }
      svc_admin_record_monitor_observations: {
        Args: { p_observations: Json }
        Returns: undefined
      }
      svc_admin_record_totp_outcome: {
        Args: { p_admin_user_id: string; p_success: boolean }
        Returns: Json
      }
      svc_admin_refresh_session_mfa: {
        Args: {
          p_admin_user_id: string
          p_auth_session_id: string
          p_verified_factor_id: string
        }
        Returns: Json
      }
      svc_admin_release_teacher_reconciliation: {
        Args: {
          p_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
          p_safe_code: string
        }
        Returns: Json
      }
      svc_admin_require_teacher_reconciliation: {
        Args: {
          p_execution_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
          p_safe_code: string
        }
        Returns: Json
      }
      svc_admin_resolve_teacher_reconciliation: {
        Args: {
          p_claim_token: string
          p_expected_operation_type: string
          p_operation_id: string
        }
        Returns: Json
      }
      svc_admin_tombstone_principal: {
        Args: { p_principal_id: string; p_runbook_operation_id: string }
        Returns: Json
      }
      svc_admin_touch_security_operation: {
        Args: { p_operation_id: string }
        Returns: Json
      }
      svc_complete_content_media_upload: {
        Args: {
          p_actor_user_id: string
          p_auth_session_id: string
          p_has_alpha: boolean
          p_height: number
          p_manifest_sha256: string
          p_master_object_path: string
          p_pixel_semantic_sha256: string
          p_processor_version: string
          p_run_id: string
          p_source_sha256: string
          p_variants: Json
          p_width: number
        }
        Returns: Json
      }
      svc_content_media_delivery: {
        Args: { p_actor_user_id: string; p_asset_ids: string[] }
        Returns: Json
      }
      svc_fail_content_media_upload: {
        Args: {
          p_actor_user_id: string
          p_auth_session_id: string
          p_failure_code: string
          p_run_id: string
        }
        Returns: Json
      }
      svc_finish_content_import_upload: {
        Args: {
          p_actor_user_id: string
          p_auth_session_id: string
          p_run_id: string
          p_status: string
        }
        Returns: undefined
      }
      svc_join_classroom: {
        Args: {
          p_actor_id: string
          p_ip_hash: string
          p_join_code: string
          p_request_id: string
        }
        Returns: Json
      }
      svc_resolve_classroom_join_code: {
        Args: { p_actor_id: string; p_ip_hash: string; p_join_code: string }
        Returns: Json
      }
      svc_verify_content_import_media: {
        Args: { p_mappings: Json }
        Returns: boolean
      }
      teacher_answer_facts: {
        Args: {
          p_chapter_id: string
          p_classroom_id: string
          p_from: string
          p_subtopic_id: string
          p_to: string
        }
        Returns: {
          answered_at: string
          chapter_id: string
          is_correct: boolean
          prompt: string
          question_id: string
          session_id: string
          stable_code: string
          subtopic_id: string
          user_id: string
        }[]
      }
      teacher_assessment_facts: {
        Args: {
          p_chapter_id: string
          p_classroom_id: string
          p_from: string
          p_source: string
          p_to: string
        }
        Returns: {
          answered_at: string
          chapter_id: string
          chapter_sort_order: number
          chapter_title: string
          is_correct: boolean
          prompt: string
          section_id: string
          section_sort_order: number
          section_title: string
          source_kind: string
          stable_code: string
          user_id: string
        }[]
      }
      teacher_assessment_question_analysis: {
        Args: {
          p_chapter_id?: string
          p_classroom_id: string
          p_from?: string
          p_source?: string
          p_to?: string
        }
        Returns: {
          attempts: number
          chapter_id: string
          chapter_sort_order: number
          chapter_title: string
          correct_rate: number
          prompt: string
          section_id: string
          section_sort_order: number
          section_title: string
          stable_code: string
        }[]
      }
      teacher_assignment_summary: {
        Args: { p_classroom_id: string; p_from?: string; p_to?: string }
        Returns: {
          assignment_id: string
          attempts: number
          completed: number
          passed: number
          status: string
          targets: number
          title: string
        }[]
      }
      teacher_chapter_completion_summary: {
        Args: { p_chapter_id?: string; p_classroom_id: string }
        Returns: {
          chapter_id: string
          chapter_sort_order: number
          chapter_title: string
          completed_students: number
          completion_rate: number
          student_statuses: Json
          total_students: number
        }[]
      }
      teacher_classroom_overview: {
        Args: {
          p_chapter_id?: string
          p_classroom_id: string
          p_from?: string
          p_to?: string
        }
        Returns: {
          average_accuracy: number
          completed_students: number
          total_students: number
          worst_subtopic_code: string
          worst_subtopic_title: string
        }[]
      }
      teacher_classroom_summary: {
        Args: {
          p_chapter_id?: string
          p_classroom_id: string
          p_from?: string
          p_subtopic_id?: string
          p_to?: string
        }
        Returns: {
          attempts: number
          average_accuracy: number
          unique_students: number
          worst_subtopic_code: string
          worst_subtopic_title: string
        }[]
      }
      teacher_list_questions: {
        Args: never
        Returns: {
          explanation: string
          options: Json
          prompt: string
          question_id: string
          stable_code: string
          status: Database["public"]["Enums"]["content_status"]
          subtopic_id: string
          version: number
        }[]
      }
      teacher_live_session_detail: {
        Args: { p_session_id: string }
        Returns: Json
      }
      teacher_live_session_report: {
        Args: { p_classroom_id: string; p_from?: string; p_to?: string }
        Returns: {
          activity_title: string
          answers: number
          completed_at: string
          correct_rate: number
          participants: number
          session_id: string
          state: string
        }[]
      }
      teacher_live_session_report_v2: {
        Args: {
          p_classroom_id: string
          p_from?: string
          p_limit?: number
          p_offset?: number
          p_to?: string
        }
        Returns: {
          activity_title: string
          answers: number
          classroom_name: string
          completed_at: string
          correct_rate: number
          participants: number
          session_id: string
          total_count: number
        }[]
      }
      teacher_question_analysis: {
        Args: {
          p_chapter_id?: string
          p_classroom_id: string
          p_from?: string
          p_subtopic_id?: string
          p_to?: string
        }
        Returns: {
          attempts: number
          correct_rate: number
          prompt: string
          stable_code: string
        }[]
      }
      teacher_question_answer_options: {
        Args: {
          p_classroom_id: string
          p_live_session_id?: string
          p_source: string
          p_stable_code: string
        }
        Returns: {
          is_correct: boolean
          option_key: string
          option_text: string
        }[]
      }
      teacher_question_detail: {
        Args: { p_classroom_id: string; p_stable_code: string }
        Returns: {
          options: Json
          prompt: string
          stable_code: string
        }[]
      }
      teacher_student_progress: {
        Args: { p_classroom_id: string; p_member_ref: string }
        Returns: Json
      }
      teacher_student_progress_v2: {
        Args: { p_classroom_id: string; p_member_ref: string }
        Returns: Json
      }
      teacher_subtopic_mastery: {
        Args: {
          p_chapter_id?: string
          p_classroom_id: string
          p_from?: string
          p_subtopic_id?: string
          p_to?: string
        }
        Returns: {
          accuracy: number
          answers: number
          students: number
          subtopic_code: string
          subtopic_title: string
        }[]
      }
      update_assignment_status: {
        Args: {
          p_assignment_id: string
          p_expected_updated_at: string
          p_status: Database["public"]["Enums"]["assignment_status"]
        }
        Returns: Json
      }
      update_teacher_account: {
        Args: {
          p_contact_email: string
          p_full_name: string
          p_idempotency_key: string
          p_reason: string
          p_receipt_id: string
          p_teacher_id: string
        }
        Returns: Json
      }
      upsert_external_activity: {
        Args: { p_payload: Json; p_request_id: string }
        Returns: Json
      }
      upsert_question_draft: {
        Args: { p_payload: Json; p_request_id: string }
        Returns: Json
      }
      upsert_review_card_draft: {
        Args: { p_payload: Json; p_request_id: string }
        Returns: Json
      }
      validate_achievement_rule_parameters: {
        Args: {
          parameters: Json
          rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          rule_version: number
        }
        Returns: boolean
      }
      validate_import_question_row: { Args: { p_row: Json }; Returns: Json }
      validate_import_review_card_row: { Args: { p_row: Json }; Returns: Json }
      validate_single_choice_options: {
        Args: { target_question_id: string }
        Returns: undefined
      }
    }
    Enums: {
      achievement_definition_status: "active" | "archived"
      achievement_progress_state: "not_started" | "in_progress" | "unlocked"
      achievement_rule_type:
        | "completed_task_count"
        | "perfect_quiz_count"
        | "resolved_mistake_count"
        | "mastered_chapter_count"
        | "level_reached"
        | "correct_streak"
        | "live_completed_count"
        | "initial_blook_owned_count"
      achievement_source_type:
        | "quiz_finalize"
        | "xp_ledger"
        | "blook_acquired"
        | "catalog_backfill"
        | "assignment_finalize"
        | "live_finalize"
        | "mistake_resolved"
        | "mastery_recomputed"
      achievement_visibility: "public" | "hidden"
      admin_actor_type:
        | "admin"
        | "pre_session_user"
        | "service"
        | "owner_out_of_band"
        | "unknown"
      admin_identity_state:
        | "active_pending_mfa"
        | "active"
        | "recovery_pending"
        | "deactivated"
      admin_invitation_status: "pending" | "accepted" | "revoked"
      admin_operation_state:
        | "pending"
        | "step1_complete"
        | "step2_complete"
        | "completed"
        | "stuck"
      admin_operation_type:
        | "reset_admin_mfa"
        | "factor_incident_isolation"
        | "owner_oob_recovery"
        | "owner_bootstrap"
      app_role: "student" | "teacher" | "admin"
      assignment_activity_type: "quiz_template" | "live_activity"
      assignment_attempt_status:
        | "in_progress"
        | "completed"
        | "expired"
        | "abandoned"
      assignment_status: "draft" | "published" | "paused" | "archived"
      classroom_member_role: "student" | "teacher"
      classroom_member_status: "active" | "inactive"
      classroom_status: "active" | "archived"
      content_import_status: "committed" | "failed"
      content_status: "draft" | "published" | "archived"
      economy_source_type:
        | "quiz_finalize"
        | "blook_purchase"
        | "achievement"
        | "assignment"
        | "live"
        | "frame_purchase"
      external_activity_status: "available" | "archived"
      live_participant_status: "active" | "left" | "removed"
      live_session_state:
        | "draft"
        | "lobby"
        | "question_open"
        | "question_feedback"
        | "completed"
        | "cancelled"
        | "paused"
      mistake_status: "open" | "resolved" | "reopened"
      publication_event_type: "publish" | "archive"
      question_type: "single_choice"
      quiz_answer_status: "correct" | "incorrect" | "timeout"
      quiz_session_purpose: "practice" | "assignment" | "remediation"
      quiz_session_status: "in_progress" | "completed" | "abandoned"
      remediation_result: "resolved" | "unresolved"
      versioned_content_type: "question" | "review_card"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      achievement_definition_status: ["active", "archived"],
      achievement_progress_state: ["not_started", "in_progress", "unlocked"],
      achievement_rule_type: [
        "completed_task_count",
        "perfect_quiz_count",
        "resolved_mistake_count",
        "mastered_chapter_count",
        "level_reached",
        "correct_streak",
        "live_completed_count",
        "initial_blook_owned_count",
      ],
      achievement_source_type: [
        "quiz_finalize",
        "xp_ledger",
        "blook_acquired",
        "catalog_backfill",
        "assignment_finalize",
        "live_finalize",
        "mistake_resolved",
        "mastery_recomputed",
      ],
      achievement_visibility: ["public", "hidden"],
      admin_actor_type: [
        "admin",
        "pre_session_user",
        "service",
        "owner_out_of_band",
        "unknown",
      ],
      admin_identity_state: [
        "active_pending_mfa",
        "active",
        "recovery_pending",
        "deactivated",
      ],
      admin_invitation_status: ["pending", "accepted", "revoked"],
      admin_operation_state: [
        "pending",
        "step1_complete",
        "step2_complete",
        "completed",
        "stuck",
      ],
      admin_operation_type: [
        "reset_admin_mfa",
        "factor_incident_isolation",
        "owner_oob_recovery",
        "owner_bootstrap",
      ],
      app_role: ["student", "teacher", "admin"],
      assignment_activity_type: ["quiz_template", "live_activity"],
      assignment_attempt_status: [
        "in_progress",
        "completed",
        "expired",
        "abandoned",
      ],
      assignment_status: ["draft", "published", "paused", "archived"],
      classroom_member_role: ["student", "teacher"],
      classroom_member_status: ["active", "inactive"],
      classroom_status: ["active", "archived"],
      content_import_status: ["committed", "failed"],
      content_status: ["draft", "published", "archived"],
      economy_source_type: [
        "quiz_finalize",
        "blook_purchase",
        "achievement",
        "assignment",
        "live",
        "frame_purchase",
      ],
      external_activity_status: ["available", "archived"],
      live_participant_status: ["active", "left", "removed"],
      live_session_state: [
        "draft",
        "lobby",
        "question_open",
        "question_feedback",
        "completed",
        "cancelled",
        "paused",
      ],
      mistake_status: ["open", "resolved", "reopened"],
      publication_event_type: ["publish", "archive"],
      question_type: ["single_choice"],
      quiz_answer_status: ["correct", "incorrect", "timeout"],
      quiz_session_purpose: ["practice", "assignment", "remediation"],
      quiz_session_status: ["in_progress", "completed", "abandoned"],
      remediation_result: ["resolved", "unresolved"],
      versioned_content_type: ["question", "review_card"],
    },
  },
} as const

