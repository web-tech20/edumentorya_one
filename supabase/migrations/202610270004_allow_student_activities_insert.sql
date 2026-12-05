-- Allow authenticated users to insert their own student activities
grant insert, select on public.student_activities to authenticated;

drop policy if exists "Users can add their own activities" on public.student_activities;
create policy "Users can add their own activities"
  on public.student_activities for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
