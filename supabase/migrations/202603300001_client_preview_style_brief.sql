alter table public.client_previews
  add column if not exists style_brief text,
  add column if not exists style_brief_request text,
  add column if not exists selected_style jsonb;
