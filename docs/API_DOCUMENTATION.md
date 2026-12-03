# REST API reference

The local origin is `http://127.0.0.1:8000`. The tables cover all 38 application operations in the generated OpenAPI schema, including aliases and the two system operations. Requests and responses use JSON except for the multipart upload, image downloads and empty 204 responses. [Swagger UI](http://127.0.0.1:8000/docs) · [OpenAPI JSON](http://127.0.0.1:8000/openapi.json)

**Access.** Public calls need no token. For an account, driver or admin call send `Authorization: Bearer <access_token>`. “Account” means either active role. Driver-only routes exclude admins, who have their own administration routes. Resource IDs are positive integers up to `2^63 − 1`. Money in responses is a JSON number in EGP. Timestamps are UTC.

## System

| Operation | Access | Response |
| --- | --- | --- |
| `GET /` | Public | 200, project name, welcome message and `docs_url` |
| `GET /api/health` | Public | 200, status, database, service and version after `SELECT 1`. Database failure returns 503. |

## Auth

| Operation | Access | Request and response |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Send `full_name`, `email`, `password` and optional `phone`. Returns 201 with the driver profile and creates a zero-balance wallet. Email conflict returns 409. |
| `POST /api/auth/login` | Public | Send `email` and `password`. Returns 200 with `access_token`, `token_type` (`bearer`) and `user`. Invalid credentials return 401. |
| `POST /api/auth/logout` | Account | Increments the account's token version. Returns 204 and invalidates previously issued tokens across sessions. |
| `GET /api/auth/me` | Account | 200, current profile. Used by the browser to restore a session. |

Registration trims and lowercases email. Passwords require at least eight characters on registration and at most 72 UTF-8 bytes. The published demo credential pairs work in `development` and `test`. Profiles contain `id`, `full_name`, `email`, `phone`, `role`, `is_active` and `created_at`.

## Users

| Operation | Access | Request and response |
| --- | --- | --- |
| `GET /api/users/me` | Account | 200, same profile as `/api/auth/me` |
| `PUT /api/users/me` | Account | Send changed fields from `full_name`, `email` and `phone`. Use null to clear the phone. Returns 200 with the updated profile, or 409 on email conflict. |

## Vehicles

Create requires `plate_number`, `vehicle_type`, `color` and `model`. The types are `sedan`, `microbus`, `light_truck` and `heavy_truck`. A plate and color allow up to 64 characters each, a model up to 120. Updates accept a subset of the creation fields. A vehicle response adds `id`, `owner_id`, `normalized_plate` and `created_at`.

| Operation | Access | Request and response |
| --- | --- | --- |
| `GET /api/vehicles` | Driver | 200, vehicles owned by the caller |
| `POST /api/vehicles` | Driver | Create for the caller. Returns 201, or 409 if the normalized plate already exists. |
| `GET /api/vehicles/{vehicle_id}` | Driver, owner | 200, one vehicle |
| `PUT /api/vehicles/{vehicle_id}` | Driver, owner | Update supplied fields. Returns 200, or 409 on a conflicting plate. |
| `DELETE /api/vehicles/{vehicle_id}` | Driver, owner | Delete the vehicle. Returns 204. |

## Wallet

| Operation | Access | Request and response |
| --- | --- | --- |
| `GET /api/wallet` | Driver | 200, own `id`, `user_id`, `balance` and `updated_at` |
| `POST /api/wallet/top-up` | Driver | Send e.g. `{"amount":100.00}`. Returns 200 with the updated wallet and creates a successful `TOP_UP`. |
| `GET /api/wallet/transactions` | Driver | 200, own wallet ledger in descending ID order. Alias of `/api/transactions`. |

Amounts must be positive and have at most two decimal places. The balance ceiling is 9,999,999,999.99 EGP. Invalid top-ups return 422.

## Tolls

| Operation | Access | Response |
| --- | --- | --- |
| `GET /api/tolls` | Public | 200, active locations ordered by ID. Each has `id`, `name`, `highway`, `is_active` and `fees` containing `vehicle_type` and `amount`. |

## Recognition

| Operation | Access | Request and response |
| --- | --- | --- |
| `POST /api/recognition/upload` | Account | Send `multipart/form-data` with `file` (JPEG, PNG or WebP) and `toll_location_id`. Returns 200 with the committed recognition and gate decision. |
| `GET /api/recognition/history` | Account | 200, visible recognitions, newest ID first. An admin sees all. A driver sees records assigned to their user ID. |
| `GET /api/recognition/{recognition_id}` | Account, same visibility | 200, one recognition. Missing or invisible records return 404. |

The upload checks decoded content, byte size (10 MiB by default) and pixel count (25,000,000 by default). An invalid image or oversized pixel count returns 400, an oversized file returns 413, and a missing or inactive toll returns 404. A driver attempting to charge another driver's recognized vehicle receives 403. `OPEN`, `CLOSED` and `PENDING_REVIEW` are business outcomes in a successful HTTP response.

Optional multipart fields `simulated_plate` (up to 64 characters) and `simulated_confidence` (0–1) are accepted only in `development` or `test`. Supplying both bypasses image inference but exercises the real upload, match, wallet and review services. Supplying either in production returns 422.

A recognition response includes `id`, `user_id`, `vehicle_id`, `toll_location_id`, `raw_ocr_text`, `normalized_ocr_text`, `confidence_score`, `processing_time_ms`, `status`, `gate_decision`, `created_at` and image paths. Use `original_image_url` directly as an API path. Prefix a non-null `cropped_plate_path` or `result_image_path` with `/api/media/`.

## Transactions

| Operation | Access | Response |
| --- | --- | --- |
| `GET /api/transactions` | Driver | 200, caller's top-ups and toll attempts |
| `GET /api/transactions/{transaction_id}` | Driver, wallet owner | 200 for one entry, 404 if missing or outside the wallet |

An entry includes `id`, `wallet_id`, `vehicle_id`, `toll_location_id`, `recognition_id`, `transaction_type`, `amount`, `status`, `failure_reason` and `created_at`. The type is `TOP_UP` or `TOLL_PAYMENT`. A failed toll carries its attempted amount and reason. Only a successful toll reduces the balance.

## Notifications

| Operation | Access | Response |
| --- | --- | --- |
| `GET /api/notifications` | Account | 200, caller's notifications, newest ID first |
| `PATCH /api/notifications/{notification_id}/read` | Account, recipient | No body required. Returns 200 with `is_read=true`. Missing or invisible entries return 404. |

## Admin

Every operation below requires an active `admin` account. A driver's token returns 403.

| Operation | Request and response |
| --- | --- |
| `GET /api/admin/dashboard` | 200, user/vehicle/transaction totals, pending reviews, collected toll revenue, daily revenue for seven UTC dates and open passages by vehicle type |
| `GET /api/admin/users` | 200, all user profiles, newest ID first |
| `GET /api/admin/vehicles` | 200, all vehicles, newest ID first |
| `POST /api/admin/vehicles` | Supply vehicle creation fields and a driver's `owner_id`. Returns 201. Missing owner returns 404, non-driver owner 422. |
| `GET /api/admin/vehicles/{vehicle_id}` | 200, vehicle for any owner |
| `PUT /api/admin/vehicles/{vehicle_id}` | Optional vehicle fields and/or driver `owner_id` to reassign. Returns 200. |
| `DELETE /api/admin/vehicles/{vehicle_id}` | 204 on deletion |
| `GET /api/admin/transactions` | 200, system-wide ledger sorted by newest timestamp then ID. Optional `plate` (normalized, exact match), `status` (`SUCCESS`, `FAILED`, `PENDING`), `date_from` and `date_to` (inclusive UTC dates, `YYYY-MM-DD`). Reversed dates return 422. |
| `GET /api/admin/reviews` | 200, pending and decided reviews, newest ID first, each with its nested recognition |
| `POST /api/admin/reviews/{review_id}/approve` | Send `corrected_plate` and optional `notes` (up to 4,000 characters). Returns 200 with the decided review. Inspect `recognition.gate_decision` for the payment outcome. |
| `POST /api/admin/reviews/{review_id}/reject` | Optional body with `notes`. Returns 200 with a rejected review and closed gate. For either decision, a missing review returns 404 and an already-decided review returns 409. |
| `GET /api/admin/reports` | 200, `total_revenue`, `total_recognitions`, `traffic_by_gate`, `payment_breakdown` and `ai_confidence` |
| `GET /api/admin/audit-logs` | 200, audit entries in descending ID order, including the actor, action, target, details and creation time |

The admin transactions page builds the CSV in the browser from the filtered results. In the reports payload, revenue counts successful toll payments, payment breakdown counts toll attempts, and confidence describes recorded scans.

## Protected Media

| Operation | Access | Response |
| --- | --- | --- |
| `GET /api/media/{category}/{filename}` | Account, visible recognition required | 200, image bytes with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`. An unavailable file or invisible reference returns 404. |

Categories are `vehicle_images` (original), `plate_images` (crop) and `recognition_results` (annotated image). Use the server-provided filename. The route checks the category, filename, resolved filesystem path, file presence and database reference. Requests without valid credentials return 401.

[Route implementations](../backend/app/api/routes/) · [Request and response schemas](../backend/app/schemas/) · [Gate decision table](SYSTEM_ARCHITECTURE.md)
