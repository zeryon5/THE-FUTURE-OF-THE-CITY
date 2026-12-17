# THE FUTURE OF THE CITY — PocketBase API

This service provides the PocketBase-compatible API used by `src/lib/api.js`.

## Render setup

1. Create a **new Web Service** from this repository (do not replace the existing static website).
2. Set **Root Directory** to `backend`.
3. Choose **Docker** runtime.
4. Add a persistent disk mounted at `/pb/pb_data` before allowing real users to register. SQLite data is stored there.
5. Deploy. The API base URL is the service's `https://....onrender.com` URL plus `/api`.

The migration creates the `players`, `chat`, `guilds`, and `admin_logs` collections. PocketBase supplies the built-in `users` authentication collection.

## Important

Do not use this with real accounts until a persistent disk is attached and the service is healthy. Render free instances may sleep and do not provide persistent disks. Never commit production credentials or database files.
