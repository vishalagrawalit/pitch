do $$
begin
  alter type public.lead_status add value if not exists 'draft';
exception
  when duplicate_object then null;
end $$;

alter table public.leads
  add column if not exists scraped_content jsonb;
