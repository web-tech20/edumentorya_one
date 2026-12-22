-- Allow public access and uploads on storage.objects for bucket 'archives'
insert into storage.buckets (id, name, public)
values ('archives', 'archives', true)
on conflict (id) do update set public = true;

create policy "Public Access to Archives Bucket"
on storage.objects for all
using ( bucket_id = 'archives' )
with check ( bucket_id = 'archives' );
