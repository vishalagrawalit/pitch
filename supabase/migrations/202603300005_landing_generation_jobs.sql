create type public.landing_generation_status as enum (
  'queued',
  'planning',
  'generating_sections',
  'assembling',
  'retrying',
  'polishing',
  'partial',
  'complete',
  'failed'
);

create table if not exists public.landing_runtime_contracts (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  contract_text text not null,
  source_model text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.landing_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  preview_id uuid not null unique references public.client_previews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  runtime_contract_version text not null default 'v1',
  status public.landing_generation_status not null default 'queued',
  current_stage text not null default 'prompt_0',
  progress_summary jsonb not null default '{}'::jsonb,
  repair_count integer not null default 0,
  failure_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.landing_generation_artifacts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.landing_generation_jobs(id) on delete cascade,
  step text not null,
  step_label text not null,
  slot_index integer not null default -1,
  target_step text not null default '',
  status text not null default 'pending',
  prompt_input text,
  output_text text,
  validator_result jsonb,
  retry_count integer not null default 0,
  duration_ms integer,
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique(job_id, step, slot_index, target_step)
);

drop trigger if exists landing_runtime_contracts_set_updated_at on public.landing_runtime_contracts;
create trigger landing_runtime_contracts_set_updated_at
  before update on public.landing_runtime_contracts
  for each row execute procedure public.set_updated_at();

drop trigger if exists landing_generation_jobs_set_updated_at on public.landing_generation_jobs;
create trigger landing_generation_jobs_set_updated_at
  before update on public.landing_generation_jobs
  for each row execute procedure public.set_updated_at();

drop trigger if exists landing_generation_artifacts_set_updated_at on public.landing_generation_artifacts;
create trigger landing_generation_artifacts_set_updated_at
  before update on public.landing_generation_artifacts
  for each row execute procedure public.set_updated_at();

alter table public.landing_runtime_contracts enable row level security;
alter table public.landing_generation_jobs enable row level security;
alter table public.landing_generation_artifacts enable row level security;

create policy "runtime contracts are owner readable"
  on public.landing_runtime_contracts for select
  using (auth.uid() is not null);

create policy "generation jobs are owner only"
  on public.landing_generation_jobs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "generation artifacts are owner readable"
  on public.landing_generation_artifacts for select
  using (
    exists (
      select 1
      from public.landing_generation_jobs jobs
      where jobs.id = landing_generation_artifacts.job_id
        and jobs.user_id = auth.uid()
    )
  );

create policy "generation artifacts are owner writable"
  on public.landing_generation_artifacts for all
  using (
    exists (
      select 1
      from public.landing_generation_jobs jobs
      where jobs.id = landing_generation_artifacts.job_id
        and jobs.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.landing_generation_jobs jobs
      where jobs.id = landing_generation_artifacts.job_id
        and jobs.user_id = auth.uid()
    )
  );
