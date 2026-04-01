export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string | null;
          avatar_url: string | null;
          business_name: string | null;
          tagline: string | null;
          website_url: string | null;
          linkedin_url: string | null;
          twitter_url: string | null;
          instagram_url: string | null;
          public_email: string | null;
          show_branding: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      client_previews: {
        Row: {
          id: string;
          user_id: string;
          slug: string;
          client_name: string;
          original_url: string;
          template_id: string;
          scraped_content: Json | null;
          processed_schema: Json | null;
          generated_landing_page_data: Json | null;
          generated_landing_page_code: string | null;
          style_brief: string | null;
          selected_style: Json | null;
          brand_colors: Json | null;
          status: "draft" | "sent" | "feedback_received";
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["client_previews"]["Row"]> & {
          user_id: string;
          slug: string;
          client_name: string;
          original_url: string;
        };
        Update: Partial<Database["public"]["Tables"]["client_previews"]["Row"]>;
      };
      landing_runtime_contracts: {
        Row: {
          id: string;
          version: string;
          contract_text: string;
          source_model: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["landing_runtime_contracts"]["Row"]> & {
          version: string;
          contract_text: string;
        };
        Update: Partial<Database["public"]["Tables"]["landing_runtime_contracts"]["Row"]>;
      };
      landing_generation_jobs: {
        Row: {
          id: string;
          preview_id: string;
          user_id: string;
          runtime_contract_version: string;
          status: Database["public"]["Enums"]["landing_generation_status"];
          current_stage: string;
          progress_summary: Json;
          repair_count: number;
          failure_message: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["landing_generation_jobs"]["Row"]> & {
          preview_id: string;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["landing_generation_jobs"]["Row"]>;
      };
      landing_generation_artifacts: {
        Row: {
          id: string;
          job_id: string;
          step: string;
          step_label: string;
          slot_index: number;
          target_step: string;
          status: string;
          prompt_input: string | null;
          output_text: string | null;
          validator_result: Json;
          retry_count: number;
          duration_ms: number | null;
          error_message: string | null;
          metadata: Json;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["landing_generation_artifacts"]["Row"]> & {
          job_id: string;
          step: string;
          step_label: string;
        };
        Update: Partial<Database["public"]["Tables"]["landing_generation_artifacts"]["Row"]>;
      };
      preview_visits: {
        Row: {
          id: string;
          preview_id: string;
          device_type: string | null;
          country: string | null;
          city: string | null;
          referrer: string | null;
          user_agent: string | null;
          ip_hash: string | null;
          session_duration: number | null;
          visited_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["preview_visits"]["Row"]> & {
          preview_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["preview_visits"]["Row"]>;
      };
      client_feedback: {
        Row: {
          id: string;
          preview_id: string;
          feedback_text: string;
          client_name: string | null;
          client_email: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["client_feedback"]["Row"]> & {
          preview_id: string;
          feedback_text: string;
        };
        Update: Partial<Database["public"]["Tables"]["client_feedback"]["Row"]>;
      };
      leads: {
        Row: {
          id: string;
          user_id: string;
          business_name: string;
          website_url: string | null;
          email: string | null;
          phone: string | null;
          address: string | null;
          city: string | null;
          category: string | null;
          rating: number | null;
          source_query: string | null;
          status: "new" | "pitched" | "converted";
          preview_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["leads"]["Row"]> & {
          user_id: string;
          business_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Row"]>;
      };
      email_connections: {
        Row: {
          id: string;
          user_id: string;
          provider: string;
          email_address: string;
          access_token: string;
          refresh_token: string | null;
          token_expires_at: string | null;
          is_active: boolean;
          warmy_mailbox_id: number | null;
          warmy_state: string | null;
          warmy_temperature: number | null;
          deliverability_score: number | null;
          placement_score: number | null;
          dns_score: number | null;
          daily_send_limit: number;
          emails_sent_today: number;
          last_send_count_reset: string;
          warmup_started_at: string | null;
          last_warmy_sync: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["email_connections"]["Row"]> & {
          user_id: string;
          provider: string;
          email_address: string;
          access_token: string;
        };
        Update: Partial<Database["public"]["Tables"]["email_connections"]["Row"]>;
      };
      email_templates: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          subject: string;
          body_html: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["email_templates"]["Row"]> & {
          user_id: string;
          name: string;
          subject: string;
          body_html: string;
        };
        Update: Partial<Database["public"]["Tables"]["email_templates"]["Row"]>;
      };
      outreach_emails: {
        Row: {
          id: string;
          user_id: string;
          preview_id: string;
          lead_id: string | null;
          recipient_email: string;
          recipient_name: string | null;
          subject: string;
          status: "sent" | "delivered" | "opened" | "clicked" | "bounced" | "failed";
          sent_at: string;
          opened_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["outreach_emails"]["Row"]> & {
          user_id: string;
          preview_id: string;
          recipient_email: string;
          subject: string;
        };
        Update: Partial<Database["public"]["Tables"]["outreach_emails"]["Row"]>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      preview_status: "draft" | "sent" | "feedback_received";
      lead_status: "new" | "pitched" | "converted";
      email_status: "sent" | "delivered" | "opened" | "clicked" | "bounced" | "failed";
      landing_generation_status:
        | "queued"
        | "planning"
        | "generating_sections"
        | "assembling"
        | "retrying"
        | "polishing"
        | "partial"
        | "complete"
        | "failed";
    };
    CompositeTypes: Record<string, never>;
  };
};
