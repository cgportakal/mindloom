export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Relationships extends Relationship[] = []> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: Relationships;
};

type JsonObject = object;

export interface Database {
  __InternalSupabase: { PostgrestVersion: '17.1' };
  public: {
    Tables: {
      ai_analyses: Table<{
        analysis_type: string;
        billing_source: string;
        branch_id: string | null;
        citations: JsonObject;
        completed_at: string | null;
        completion_tokens: number;
        created_at: string;
        error_message: string | null;
        estimated_cost_usd: number;
        id: string;
        node_id: string;
        prompt_tokens: number;
        provider_model: string;
        requested_by: string | null;
        result_markdown: string | null;
        result_structured: JsonObject;
        status: string;
        workspace_id: string;
      }>;
      ai_sessions: Table<{
        branch_id: string | null;
        completeness_score: number;
        created_at: string;
        created_by: string;
        id: string;
        messages: JsonObject;
        node_id: string;
        session_mode: string;
        unanswered_questions: JsonObject;
        updated_at: string;
        workspace_id: string;
      }>;
      attachment_highlights: Table<{
        attachment_id: string;
        created_at: string;
        created_by: string;
        id: string;
        linked_idea_node_id: string | null;
        note_md: string;
        timestamp_seconds: number;
        workspace_id: string;
      }, [{"foreignKeyName":"attachment_highlights_attachment_id_fkey","columns":["attachment_id"],"isOneToOne":false,"referencedRelation":"attachments","referencedColumns":["id"]},{"foreignKeyName":"attachment_highlights_linked_idea_node_id_fkey","columns":["linked_idea_node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      attachments: Table<{
        bucket_id: string;
        created_at: string;
        duration_seconds: number | null;
        file_size_bytes: number;
        height_px: number | null;
        id: string;
        mime_type: string;
        node_id: string;
        original_file_name: string | null;
        page_count: number | null;
        storage_path: string;
        timeline_entry_id: string | null;
        uploaded_by: string;
        width_px: number | null;
        workspace_id: string;
      }, [{"foreignKeyName":"attachments_node_id_fkey","columns":["node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      capture_inbox_queue: Table<{
        created_at: string;
        error_detail: string | null;
        external_message_id: string | null;
        id: string;
        processed_at: string | null;
        processing_status: string;
        raw_payload: JsonObject;
        resulting_node_id: string | null;
        source_channel: string;
        user_id: string;
        workspace_id: string;
      }>;
      external_identities: Table<{
        channel: string;
        created_at: string;
        external_user_id: string;
        external_username: string | null;
        id: string;
        is_verified: boolean;
        user_id: string;
        verified_at: string | null;
        workspace_id: string;
      }>;
      external_identity_link_challenges: Table<{
        attempt_count: number;
        challenge_code_hash: string;
        channel: string;
        consumed_at: string | null;
        created_at: string;
        expires_at: string;
        external_user_id: string;
        external_username: string | null;
        id: string;
        user_id: string;
        workspace_id: string;
      }>;
      media_highlights: Table<{
        char_range_end: number | null;
        char_range_start: number | null;
        created_at: string;
        created_by: string;
        highlight_kind: string;
        id: string;
        linked_idea_node_id: string | null;
        media_node_id: string;
        quoted_text: string | null;
        timestamp_seconds: number | null;
        user_annotation: string | null;
        workspace_id: string;
      }, [{"foreignKeyName":"media_highlights_media_node_id_fkey","columns":["media_node_id"],"isOneToOne":false,"referencedRelation":"media_items","referencedColumns":["node_id"]},{"foreignKeyName":"media_highlights_linked_idea_node_id_fkey","columns":["linked_idea_node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      media_items: Table<{
        completed_at: string | null;
        consumption_status: string;
        cover_image_url: string | null;
        created_at: string;
        creator_or_author: string | null;
        estimated_duration_minutes: number | null;
        external_catalog_id: string | null;
        external_catalog_source: string | null;
        external_rating: number | null;
        last_position_seconds: number;
        media_subtype: string;
        node_id: string;
        personal_rating: number | null;
        playable_stream_url: string | null;
        progress_percent: number;
        reader_clean_markdown: string | null;
        release_year: number | null;
        source_url: string | null;
        summary: string | null;
        tts_audio_storage_path: string | null;
        updated_at: string;
        watch_or_listen_providers: JsonObject;
        workspace_id: string;
      }, [{"foreignKeyName":"media_items_node_id_fkey","columns":["node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      mind_nodes: Table<{
        active_branch_id: string | null;
        allow_ai_processing: boolean;
        archived_at: string | null;
        capture_source: string;
        client_mutation_id: string | null;
        created_at: string;
        created_by: string;
        current_content_md: string;
        id: string;
        is_pinned: boolean;
        is_vault: boolean;
        last_touched_at: string;
        metadata: JsonObject;
        node_type: string;
        search_vector: unknown;
        stage: string;
        summary: string | null;
        tags: string[];
        title: string;
        updated_at: string;
        workspace_id: string;
      }>;
      node_branches: Table<{
        created_at: string;
        created_by: string;
        display_title: string;
        forked_from_version_id: string | null;
        head_version_id: string | null;
        hypothesis_note: string | null;
        id: string;
        is_default: boolean;
        name: string;
        node_id: string;
        status: string;
        updated_at: string;
        workspace_id: string;
      }>;
      node_embeddings: Table<{
        content_hash: string;
        embedding: string;
        embedding_model: string;
        node_id: string;
        updated_at: string;
        workspace_id: string;
      }>;
      node_links: Table<{
        context_note: string | null;
        created_at: string;
        id: string;
        link_type: string;
        similarity_score: number | null;
        source_node_id: string;
        target_node_id: string;
        workspace_id: string;
      }, [{"foreignKeyName":"node_links_source_node_id_fkey","columns":["source_node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]},{"foreignKeyName":"node_links_target_node_id_fkey","columns":["target_node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      node_versions: Table<{
        author_kind: string;
        branch_id: string;
        change_summary: string | null;
        content_md_snapshot: string;
        created_at: string;
        created_by: string | null;
        id: string;
        metadata_snapshot: JsonObject;
        node_id: string;
        parent_version_id: string | null;
        title_snapshot: string;
        version_number: number;
        workspace_id: string;
      }>;
      profiles: Table<{
        avatar_url: string | null;
        created_at: string;
        display_name: string | null;
        id: string;
        preferred_currency: string;
        preferred_locale: string;
        timezone: string;
        updated_at: string;
        vault_pin_failed_attempts: number;
        vault_pin_hash: string | null;
        vault_pin_locked_until: string | null;
        weekly_digest_day: number;
        weekly_digest_enabled: boolean;
      }>;
      project_tasks: Table<{
        assigned_to: string | null;
        branch_id: string | null;
        completed_at: string | null;
        created_at: string;
        description_md: string | null;
        due_date: string | null;
        estimated_cost_amount: number | null;
        id: string;
        node_id: string;
        priority: number;
        sort_order: number;
        status: string;
        title: string;
        updated_at: string;
        workspace_id: string;
      }>;
      push_tokens: Table<{
        created_at: string;
        device_name: string | null;
        expo_push_token: string;
        id: string;
        last_seen_at: string;
        platform: string;
        updated_at: string;
        user_id: string;
      }>;
      reminders: Table<{
        channels: string[];
        context_prompt: string | null;
        created_at: string;
        id: string;
        last_sent_at: string | null;
        natural_language_input: string | null;
        node_id: string;
        remind_at: string;
        reminder_kind: string;
        snooze_count: number;
        status: string;
        updated_at: string;
        user_id: string;
        workspace_id: string;
      }, [{"foreignKeyName":"reminders_node_id_fkey","columns":["node_id"],"isOneToOne":false,"referencedRelation":"mind_nodes","referencedColumns":["id"]}]>;
      serendipity_offers: Table<{
        created_at: string;
        decided_at: string | null;
        id: string;
        node_id: string;
        snooze_until: string | null;
        status: string;
        week_start: string;
        user_id: string;
        workspace_id: string;
      }>;
      timeline_entries: Table<{
        body_md: string;
        branch_id: string | null;
        client_mutation_id: string | null;
        created_at: string;
        created_by: string | null;
        entry_type: string;
        extracted_text: string | null;
        id: string;
        node_id: string;
        ocr_text: string | null;
        structured_payload: JsonObject;
        synthesized_in_version_id: string | null;
        transcript_text: string | null;
        workspace_id: string;
      }>;
      timeline_entry_revisions: Table<{
        corrected_text: string;
        created_at: string;
        created_by: string | null;
        id: string;
        node_id: string;
        timeline_entry_id: string;
        workspace_id: string;
      }>;
      user_ai_credentials: Table<{
        created_at: string;
        created_by: string;
        id: string;
        is_active: boolean;
        key_label: string;
        masked_hint: string;
        model: string | null;
        provider: string;
        updated_at: string;
        vault_secret_id: string;
        workspace_id: string;
      }>;
      workspace_members: Table<{
        created_at: string;
        id: string;
        role: string;
        user_id: string;
        workspace_id: string;
      }>;
      billing_events: Table<{
        event_id: string;
        event_type: string;
        id: string;
        payload: Json;
        processed_at: string;
        provider: string;
        workspace_id: string;
      }>;
      billing_subscriptions: Table<{
        cancel_at_period_end: boolean;
        created_at: string;
        current_period_end: string | null;
        id: string;
        plan_tier: string;
        provider: string;
        provider_customer_id: string | null;
        provider_price_id: string | null;
        provider_subscription_id: string;
        status: string;
        updated_at: string;
        workspace_id: string;
      }>;
      workspaces: Table<{
        created_at: string;
        default_ai_enabled: boolean;
        default_currency: string;
        default_locale: string;
        id: string;
        monthly_ai_credit_limit_usd: number;
        name: string;
        owner_id: string;
        plan_tier: string;
        slug: string;
        updated_at: string;
      }>;
    };
    Views: {
      v_free_time_candidates: {
        Row: {
          node_id: string;
          workspace_id: string;
          title: string;
          summary: string | null;
          tags: string[];
          media_subtype: string;
          consumption_status: string;
          estimated_duration_minutes: number | null;
          progress_percent: number;
          cover_image_url: string | null;
          created_at: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      apply_billing_subscription: {
        Args: {
          p_provider: string;
          p_event_id: string;
          p_event_type: string;
          p_workspace_id: string;
          p_provider_subscription_id: string;
          p_provider_customer_id: string | null;
          p_provider_price_id: string | null;
          p_plan_tier: string;
          p_status: string;
          p_monthly_ai_credit_limit_usd: number;
          p_current_period_end: string | null;
          p_cancel_at_period_end: boolean;
          p_payload?: Json;
        };
        Returns: boolean;
      };
      has_vault_pin: { Args: Record<string, never>; Returns: boolean | null };
      save_ai_credential: {
        Args: {
          p_workspace_id: string;
          p_provider: string;
          p_key: string;
          p_label?: string | null;
          p_model?: string | null;
        };
        Returns: undefined;
      };
      delete_ai_credential: {
        Args: { p_workspace_id: string; p_provider: string };
        Returns: undefined;
      };
      read_user_ai_credential: {
        Args: { p_user_id: string; p_provider: string };
        Returns: Array<{ api_key: string; model: string | null }>;
      };
      commit_node_version: {
        Args: {
          p_node_id: string;
          p_title: string;
          p_content_md: string;
          p_change_summary?: string | null;
          p_author_kind?: string;
        };
        Returns: string;
      };
      rollback_node_version: { Args: { p_version_id: string }; Returns: string };
      fork_node_branch: {
        Args: {
          p_node_id: string;
          p_from_version_id: string;
          p_name: string;
          p_display_title: string;
          p_hypothesis_note?: string | null;
        };
        Returns: string;
      };
      switch_node_branch: { Args: { p_branch_id: string }; Returns: string };
      complete_branch_merge: {
        Args: {
          p_source_branch_id: string;
          p_merged_title: string;
          p_merged_content_md: string;
          p_change_summary?: string | null;
        };
        Returns: string;
      };
      create_attachment_capture: {
        Args: {
          p_workspace_id: string;
          p_node_id: string;
          p_client_mutation_id: string;
          p_kind: string;
          p_body_md: string;
          p_storage_path: string;
          p_mime_type: string;
          p_original_file_name: string;
          p_file_size_bytes: number;
        };
        Returns: Json;
      };
      health_ping: { Args: Record<string, never>; Returns: number };
      hybrid_search_nodes: {
        Args: {
          p_query: string;
          p_query_embedding?: string | null;
          p_workspace_id?: string | null;
          p_stage?: string | null;
          p_include_vault?: boolean | null;
          p_similarity_threshold?: number | null;
          p_match_count?: number | null;
        };
        Returns: Array<{
          id: string;
          title: string;
          current_content_md: string;
          stage: string;
          created_at: string;
          text_score: number | null;
          vector_score: number | null;
          hybrid_score: number;
        }>;
      };
      match_related_nodes: { Args: Record<string, unknown>; Returns: unknown };
      [key: string]: { Args: Record<string, unknown>; Returns: unknown };
    };
    Enums: { [key in never]: never };
    CompositeTypes: { [key in never]: never };
  };
}
