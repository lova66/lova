-- Authenticated users must not be able to truncate the specialty catalog,
-- create triggers on it, or add foreign-key references to it. Owner DML remains
-- protected by the existing owner-only RLS policies.
REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.lova_specialty_tools
FROM authenticated;
