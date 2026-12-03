# Database design

The default database is `backend/saree.db`. FastAPI opens SQLAlchemy sessions against ten tables. The field lists below follow the model metadata. `enum` means a constrained string, with allowed values shown in the last column. `UTC now` denotes a creation-time timestamp. The model's UTC type restores timezone information when reading from SQLite.

## Connections and write boundaries

On each SQLite connection, `backend/app/database/connection.py` enables `PRAGMA journal_mode=WAL` and `PRAGMA foreign_keys=ON`. The connection has a 30-second timeout. WAL allows concurrent readers while SQLite serializes writers. Before startup seeding, top-up, passage settlement or review resolution, the service reserves the writer with `BEGIN IMMEDIATE` where needed. This makes the balance check and duplicate check part of the same write transaction as the resulting ledger entry.

`backend/app/database/init_db.py` creates missing tables at startup. `backend/app/database/seed.py` fills missing demo/reference rows and preserves an existing wallet balance. A fresh database has two accounts, one funded wallet (250 EGP), two vehicles, four toll locations and sixteen fee rows.

## Relationships

A user can own many vehicles and notifications. Each transaction requires a wallet. Each recognition requires a toll location, but an unresolved plate may lack a vehicle. Financial entries can outlive a deleted vehicle. A pending recognition can have a single review, whose reviewer also references the users table. The table definitions below show the delete action on each foreign key. A reference with no explicit delete action follows SQLite's default `NO ACTION`.

## `users`

Both roles authenticate here. Public registration creates a driver and an empty wallet. An active account and the current token version are required for every protected request.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `full_name` | VARCHAR(160) | No | — |
| `email` | VARCHAR(254) | No | Unique. Indexed |
| `phone` | VARCHAR(32) | Yes | — |
| `hashed_password` | VARCHAR(255) | No | — |
| `role` | enum | No | Default `driver`. `driver`, `admin` |
| `token_version` | INTEGER | No | Default `0` |
| `is_active` | BOOLEAN | No | Default `true` |
| `created_at` | DATETIME | No | Default UTC now |

## `wallets`

A driver has one wallet. The unique user reference enforces at most one wallet per account. The balance has a database check of zero or greater. Money is denominated in EGP. Updates to the row refresh its UTC timestamp through SQLAlchemy.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `user_id` | INTEGER | No | Unique. FK → `users.id`, `ON DELETE CASCADE` |
| `balance` | NUMERIC(12, 2) | No | Default `0` |
| `updated_at` | DATETIME | No | Default UTC now |

## `vehicles`

Each vehicle belongs to one driver. The entered plate remains available for display. Its globally unique normalized key is used for searches and toll matching.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `owner_id` | INTEGER | No | Indexed. FK → `users.id`, `ON DELETE CASCADE` |
| `plate_number` | VARCHAR(64) | No | — |
| `normalized_plate` | VARCHAR(64) | No | Unique. Indexed |
| `vehicle_type` | enum | No | `sedan`, `microbus`, `light_truck`, `heavy_truck` |
| `color` | VARCHAR(64) | No | — |
| `model` | VARCHAR(120) | No | — |
| `created_at` | DATETIME | No | Default UTC now |

## `toll_locations`

Each toll location has a unique name. The public toll list and new uploads use active locations.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `name` | VARCHAR(200) | No | Unique |
| `highway` | VARCHAR(200) | No | — |
| `is_active` | BOOLEAN | No | Default `true` |
| `created_at` | DATETIME | No | Default UTC now |

## `toll_fees`

A location has one fee per vehicle type. A composite unique constraint covers (toll_location_id, vehicle_type), and the amount has a nonnegative check. On a fresh seed every location has sedan 20, microbus 30, light truck 40 and heavy truck 75 EGP.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `toll_location_id` | INTEGER | No | FK → `toll_locations.id`, `ON DELETE CASCADE` |
| `vehicle_type` | enum | No | `sedan`, `microbus`, `light_truck`, `heavy_truck` |
| `amount` | NUMERIC(12, 2) | No | — |

## `recognition_records`

One row records one committed scan. Its paths are relative to the storage root. The API derives original_image_url from original_image_path. Confidence must be between 0 and 1 inclusive and processing time must be nonnegative. The user is initially the uploader and becomes the owner on a matched charge attempt.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `user_id` | INTEGER | Yes | Indexed. FK → `users.id`, `ON DELETE SET NULL` |
| `toll_location_id` | INTEGER | No | Indexed. FK → `toll_locations.id` |
| `vehicle_id` | INTEGER | Yes | Indexed. FK → `vehicles.id`, `ON DELETE SET NULL` |
| `original_image_path` | TEXT | No | — |
| `cropped_plate_path` | TEXT | Yes | — |
| `result_image_path` | TEXT | Yes | — |
| `raw_ocr_text` | TEXT | Yes | — |
| `normalized_ocr_text` | VARCHAR(64) | Yes | Indexed |
| `confidence_score` | DOUBLE | No | Default `0` |
| `processing_time_ms` | DOUBLE | No | Default `0` |
| `status` | enum | No | `AUTO_MATCHED`, `PENDING_REVIEW`, `UNKNOWN_VEHICLE`, `DUPLICATE_BLOCKED`, `FAILED` |
| `gate_decision` | enum | No | `OPEN`, `CLOSED`, `PENDING_REVIEW` |
| `created_at` | DATETIME | No | Default UTC now |

## `transactions`

Every ledger entry belongs to a wallet. A top-up needs only the wallet. A toll attempt records the fee, outcome and associated passage. The duplicate guard checks successful tolls for the same vehicle and gate within the configured interval.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `wallet_id` | INTEGER | No | Indexed. FK → `wallets.id` |
| `vehicle_id` | INTEGER | Yes | Indexed. FK → `vehicles.id`, `ON DELETE SET NULL` |
| `toll_location_id` | INTEGER | Yes | Indexed. FK → `toll_locations.id`, `ON DELETE SET NULL` |
| `recognition_id` | INTEGER | Yes | Indexed. FK → `recognition_records.id`, `ON DELETE SET NULL` |
| `transaction_type` | enum | No | `TOLL_PAYMENT`, `TOP_UP` |
| `amount` | NUMERIC(12, 2) | No | — |
| `status` | enum | No | `SUCCESS`, `FAILED`, `PENDING` |
| `failure_reason` | TEXT | Yes | — |
| `created_at` | DATETIME | No | Default UTC now |

## `manual_reviews`

A recognition can have at most one review. A SQLite trigger makes original_ai_text immutable. Approval stores a separate correction, and resolves the recognition using the corrected normalized key. The reviewer and review time are set on resolution.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `recognition_id` | INTEGER | No | Unique. FK → `recognition_records.id`, `ON DELETE CASCADE` |
| `original_ai_text` | TEXT | No | — |
| `corrected_plate` | VARCHAR(64) | Yes | — |
| `reviewer_id` | INTEGER | Yes | Indexed. FK → `users.id`, `ON DELETE SET NULL` |
| `decision` | enum | No | Default `PENDING`. `PENDING`, `APPROVED`, `REJECTED` |
| `notes` | TEXT | Yes | — |
| `reviewed_at` | DATETIME | Yes | — |
| `created_at` | DATETIME | No | Default UTC now |

## `notifications`

A successful or insufficient-funds toll attempt adds a message to the vehicle owner's account. Marking a notification as read sets is_read to true.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `user_id` | INTEGER | No | Indexed. FK → `users.id`, `ON DELETE CASCADE` |
| `title` | VARCHAR(200) | No | — |
| `message` | TEXT | No | — |
| `is_read` | BOOLEAN | No | Default `false` |
| `created_at` | DATETIME | No | Default UTC now |

## `audit_logs`

Review resolution records the acting administrator, manual_review target and decision. The details text contains JSON with the recognition ID, status and gate decision. target_id is an application-level reference qualified by target_type.

| Column | Type | Nullable | Keys, defaults and constraints |
| --- | --- | --- | --- |
| `id` | INTEGER | No | Primary key |
| `actor_id` | INTEGER | Yes | Indexed. FK → `users.id`, `ON DELETE SET NULL` |
| `action` | VARCHAR(100) | No | — |
| `target_type` | VARCHAR(100) | No | — |
| `target_id` | INTEGER | Yes | — |
| `details` | TEXT | Yes | — |
| `created_at` | DATETIME | No | Default UTC now |

## Egyptian plate comparison

1. Apply Unicode NFC to the input.
2. Translate `٠١٢٣٤٥٦٧٨٩` to `0123456789`. Fold `أ إ آ` to `ا`, `ة` to `ه`, `ى` to `ي`, `ؤ` to `و` and `ئ` to `ي`.
3. Keep only characters for which Python's `isalnum()` is true, in their original order. This removes spaces and punctuation. Latin letter case is preserved.
4. Store the entered plate in `vehicles.plate_number` and the key in `vehicles.normalized_plate`. Registration rejects an empty key. Two registrations with the same key conflict across all owners.

For example, `أ ب ج ١٢٣٤` and `ابج 1234` both produce `ابج1234`. The same backend function prepares OCR matches, reviewer corrections and the admin's exact-plate transaction filter. Real OCR applies an additional completeness check before automatic matching.

[ORM models](../backend/app/models/) · [Normalizer](../backend/app/utils/plate_normalizer.py) · [HTTP API](API_DOCUMENTATION.md)
