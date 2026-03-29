alter table public.leads
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

update public.leads
set updated_at = created_at
where updated_at is null;

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
  before update on public.leads
  for each row execute procedure public.set_updated_at();
