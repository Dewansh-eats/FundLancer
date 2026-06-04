# PriceStack Backend API Map

This is a high‑level map of the FastAPI routes grouped by module. All routes require authentication unless noted.

Auth (`/auth`)
- POST `/auth/login` — Login with email/password; returns access + refresh tokens.
- POST `/auth/refresh` — Rotate refresh token; returns new access + refresh.
- POST `/auth/logout` — Revoke provided refresh token (single session logout).

Users (`/users`)
- POST `/users/` — Register a new user (public).
- GET `/users/` — List users (admin only; pagination via `limit`, `offset`).
- GET `/users/me` — Get current user profile.
- PATCH `/users/me` — Update current user profile (name, bio, phone, etc.; password allowed).
- POST `/users/me/avatar` — Upload avatar image; returns updated user with `avatar_url`.
- PATCH `/users/superuser` — Grant/revoke superuser by email (admin only).

Projects (`/projects`)
- POST `/projects/` — Create project.
- GET `/projects/` — List my projects (`limit`, `offset`, optional `status`, `pinned`).
- GET `/projects/{project_id}` — Get my project by id.
- PATCH `/projects/{project_id}` — Update my project.
- DELETE `/projects/{project_id}` — Delete my project.

Pricing: Lists & Items (`/pricing`)
- POST `/pricing/lists` — Create a price list.
- GET `/pricing/lists` — List my price lists (`limit`, `offset`).
- GET `/pricing/lists/{list_id}` — Get price list with items.
- PATCH `/pricing/lists/{list_id}` — Update a price list.
- DELETE `/pricing/lists/{list_id}` — Delete a price list.
- POST `/pricing/lists/{list_id}/items` — Add price item to list.
- GET `/pricing/lists/{list_id}/items` — List items of price list.
- PATCH `/pricing/items/{item_id}` — Update price item.
- DELETE `/pricing/items/{item_id}` — Delete price item.

Pricing: Calculator (`/pricing`)
- POST `/pricing/calculate_inr` — Predict hourly rate (INR), calibrate vs market, and return quotes; saves a snapshot.

Pricing Snapshots (`/pricing/snapshots`)
- POST `/pricing/snapshots/` — Create snapshot (payload + result JSON).
- GET `/pricing/snapshots/` — List my snapshots (`limit`, `offset`).
- GET `/pricing/snapshots/{snapshot_id}` — Get my snapshot.
- PATCH `/pricing/snapshots/{snapshot_id}` — Update snapshot title.
- DELETE `/pricing/snapshots/{snapshot_id}` — Delete my snapshot.
- DELETE `/pricing/snapshots/` — Delete all my snapshots.

Invoices (`/invoices`)
- POST `/invoices/` — Create invoice (optional `project_id` must belong to user).
- GET `/invoices/` — List my invoices (optional `project_id`).
- GET `/invoices/{invoice_id}` — Get my invoice by id.
- PATCH `/invoices/{invoice_id}` — Update my invoice.
- DELETE `/invoices/{invoice_id}` — Delete my invoice.

Transactions (`/transactions`)
- POST `/transactions/` — Create transaction (optional `project_id` validation).
- GET `/transactions/` — List my transactions (optional `project_id`).
- GET `/transactions/{transaction_id}` — Get my transaction.
- PATCH `/transactions/{transaction_id}` — Update my transaction.
- DELETE `/transactions/{transaction_id}` — Delete my transaction.

Notes (`/notes`)
- POST `/notes/` — Create note (optional `project_id` validation).
- GET `/notes/` — List my notes.
- PATCH `/notes/{note_id}` — Update my note.
- DELETE `/notes/{note_id}` — Delete my note.

Activities (`/activities`)
- POST `/activities/` — Create activity entry.
- GET `/activities/` — List my activities.
- PATCH `/activities/{activity_id}` — Update my activity.
- DELETE `/activities/{activity_id}` — Delete my activity.

Links (`/links`)
- POST `/links/` — Create link (optional `project_id` validation).
- GET `/links/` — List my links (optional `project_id`).
- GET `/links/{link_id}` — Get my link.
- PATCH `/links/{link_id}` — Update my link.
- DELETE `/links/{link_id}` — Delete my link.

Notes
- All endpoints that operate on user data require a valid Bearer access token.
- Many create/update endpoints accept project_id and validate ownership.
- Full interactive documentation is available at `/docs` (Swagger UI) and `/redoc` when the app is running.

