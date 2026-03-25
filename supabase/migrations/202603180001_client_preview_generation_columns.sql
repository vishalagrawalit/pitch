alter table public.client_previews
  add column if not exists generated_landing_page_data jsonb,
  add column if not exists saved_landing_page_prompt text;
