create index if not exists leads_user_id_updated_at_desc_idx
  on public.leads (user_id, updated_at desc);
