alter table public.client_previews
  add column if not exists generated_landing_page_code text;
