alter table public.client_previews
  drop column if exists style_brief_request,
  drop column if exists saved_landing_page_prompt;
