# LOVA storage provider rollout

- New ImageKit uploads are disabled.
- Existing ImageKit project files are preserved for legacy access and migration.
- Tigris and Yeap configuration status is available from the authenticated `/api/v1/storage/status` endpoint.
- Credentials-present is not equivalent to a successful connection test.
- Cloud uploads remain disabled until a real upload, read-back, and delete test passes for a configured provider.
- Local-first project saving remains available.
