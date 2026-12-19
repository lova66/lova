# LOVA MEGA connector compatibility spike

This directory is a build gate for the official MEGA C++ SDK. It is not yet a running connector.

## What this gate proves

- The pinned upstream MEGA SDK can be configured with its documented CMake + vcpkg build path on Ubuntu 24.04.
- LOVA can compile and link a small C++ target against `MEGA::SDKlib`.
- The upstream SDK and vcpkg revisions are pinned for repeatability.

## What it does not prove

- No MEGA account login, MFA, upload, download, session persistence, or file integrity test is performed.
- No HTTP endpoint or LOVA UI integration is exposed.
- A successful GitHub-hosted build does not prove the binary fits Railway Free's 0.5 GB RAM limit.
- No credentials, app key, session token, or user files are used.

## Why this is separate

The existing root `Dockerfile` starts the current Node backend (`backend/start.mjs`), which runs the catalog, session-control, and gateway processes. MEGA is not connected to those routes. Keep this SDK build isolated until its native runtime, memory footprint, and secure per-user session lifecycle are proven.

## Upstream sources

- Official MEGA SDK: https://github.com/meganz/sdk
- SDK CMake and vcpkg build instructions: https://github.com/meganz/sdk#how-to-build-the-sdk-library

Do not deploy this smoke target as a storage service. Do not collect MEGA credentials until a reviewed authentication and session implementation exists.
