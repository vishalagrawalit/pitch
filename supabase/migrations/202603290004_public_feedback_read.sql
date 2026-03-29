create policy "feedback is public readable"
  on public.client_feedback for select
  using (
    exists (
      select 1
      from public.client_previews previews
      where previews.id = client_feedback.preview_id
    )
  );
