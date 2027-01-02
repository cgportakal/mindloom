-- ============================================================================
-- Migration: 20270102000000_hybrid_search_nodes.sql
-- Açıklama : Metin (GIN) + vektör (HNSW) birleşik hibrit arama RPC'si.
--            Security invoker; RLS ve mahremiyet filtreleri çağıran kapsamında.
-- ============================================================================

create or replace function public.hybrid_search_nodes(
  p_query text,
  p_query_embedding vector(1536) default null,
  p_workspace_id uuid default null,
  p_stage text default null,
  p_include_vault boolean default false,
  p_similarity_threshold float default 0.65,
  p_match_count int default 20
)
returns table (
  id uuid,
  title text,
  current_content_md text,
  stage text,
  created_at timestamptz,
  text_score double precision,
  vector_score double precision,
  hybrid_score double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      nullif(btrim(coalesce(p_query, '')), '') as cleaned_query,
      case
        when nullif(btrim(coalesce(p_query, '')), '') is null then null::tsquery
        else websearch_to_tsquery('simple', p_query)
      end as ts_query
  ),
  scoped_nodes as (
    select mn.id, mn.workspace_id, mn.title, mn.current_content_md, mn.stage,
      mn.created_at, mn.search_vector, mn.is_vault, mn.allow_ai_processing, mn.created_by
    from public.mind_nodes mn
    where
      (p_stage is null or mn.stage = p_stage)
      and (p_include_vault = true or mn.is_vault = false)
      and (
        (p_workspace_id is not null and mn.workspace_id = p_workspace_id)
        or (p_workspace_id is null and mn.created_by = (select auth.uid()))
      )
  ),
  text_matches as (
    select
      sn.id, sn.title, sn.current_content_md, sn.stage, sn.created_at,
      ts_rank_cd(sn.search_vector, params.ts_query)::double precision as text_score
    from scoped_nodes sn
    cross join params
    where params.cleaned_query is not null
      and params.ts_query is not null
      and sn.search_vector @@ params.ts_query
    order by text_score desc, sn.created_at desc
    limit least(greatest(p_match_count, 1) * 2, 100)
  ),
  text_ranked as (
    select
      tm.id, tm.title, tm.current_content_md, tm.stage, tm.created_at, tm.text_score,
      row_number() over (order by tm.text_score desc, tm.created_at desc) as text_rank
    from text_matches tm
  ),
  vector_matches as (
    select
      sn.id, sn.title, sn.current_content_md, sn.stage, sn.created_at,
      (1 - (ne.embedding OPERATOR(public.<=>) p_query_embedding))::double precision as vector_score
    from public.node_embeddings ne
    join scoped_nodes sn on sn.id = ne.node_id and sn.workspace_id = ne.workspace_id
    where p_query_embedding is not null
      and sn.allow_ai_processing = true
      and (1 - (ne.embedding OPERATOR(public.<=>) p_query_embedding)) >= p_similarity_threshold
    order by ne.embedding OPERATOR(public.<=>) p_query_embedding asc
    limit least(greatest(p_match_count, 1) * 2, 100)
  ),
  vector_ranked as (
    select
      vm.id, vm.title, vm.current_content_md, vm.stage, vm.created_at, vm.vector_score,
      row_number() over (order by vm.vector_score desc, vm.created_at desc) as vector_rank
    from vector_matches vm
  ),
  candidates as (
    select
      tr.id, tr.title, tr.current_content_md, tr.stage, tr.created_at,
      tr.text_score,
      null::double precision as vector_score,
      (1.0 / (60.0 + tr.text_rank))::double precision as hybrid_score
    from text_ranked tr
    union all
    select
      vr.id, vr.title, vr.current_content_md, vr.stage, vr.created_at,
      null::double precision as text_score,
      vr.vector_score,
      (1.0 / (60.0 + vr.vector_rank))::double precision as hybrid_score
    from vector_ranked vr
  ),
  fused as (
    select
      c.id, c.title, c.current_content_md, c.stage, c.created_at,
      max(c.text_score) as text_score,
      max(c.vector_score) as vector_score,
      sum(c.hybrid_score)::double precision as hybrid_score
    from candidates c
    group by c.id, c.title, c.current_content_md, c.stage, c.created_at
  )
  select
    f.id, f.title, f.current_content_md, f.stage, f.created_at,
    f.text_score, f.vector_score, f.hybrid_score
  from fused f
  order by f.hybrid_score desc, f.vector_score desc nulls last, f.text_score desc nulls last, f.created_at desc
  limit least(greatest(p_match_count, 1), 100);
$$;

revoke all on function public.hybrid_search_nodes(text, vector, uuid, text, boolean, float, int) from public;
grant execute on function public.hybrid_search_nodes(text, vector, uuid, text, boolean, float, int) to authenticated, service_role;
