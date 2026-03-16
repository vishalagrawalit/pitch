update public.leads
set source_query = coalesce(source_query, 'manual')
where source_query is null;

alter table public.leads
alter column source_query set not null;
