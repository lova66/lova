update storage.buckets set file_size_limit = 52428800 where id = 'lova-cloud';
update public.storage_quotas set max_file_bytes = 52428800, updated_at = now() where plan = 'free';