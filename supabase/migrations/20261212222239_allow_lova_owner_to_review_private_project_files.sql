create policy university_project_files_owner_read
on storage.objects
for select
to authenticated
using (
  bucket_id = 'lova-university-projects'
  and public.is_lova_owner()
);