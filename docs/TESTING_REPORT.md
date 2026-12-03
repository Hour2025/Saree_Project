# Final verification report

Verification on **4 December 2026** used the repository's Windows backend virtual environment and the frontend's installed lockfile dependencies. All three requested checks exited with code 0.

| Working directory | Command | Observed result |
| --- | --- | --- |
| `backend/` | `.\venv\Scripts\pytest.exe tests -v` | **30 passed**, 0 failed, 0 skipped, 1 warning in 33.15 s. Python 3.13.7, pytest 9.2.0. |
| `frontend/` | `npm.cmd run lint` | **0 errors.** A second run with `-- --format json` returned an empty diagnostics list across 41 files and 104 rules. |
| `frontend/` | `npm.cmd run build` | **Production build succeeded** with Vite 8.4.0. It transformed 2,885 modules, wrote `dist/index.html` and route assets, and reported 4.81 s. |

The one warning comes from the FastAPI/Starlette `TestClient` dependency deprecating use of `httpx`. The first sandboxed attempt stalled while Windows asyncio established its local socket pair. The reported complete run used the same tests and interpreter with local socket access. The pytest fixtures create and seed temporary SQLite databases, and upload tests use temporary image storage.

## API and payment scenarios — 17 cases

The tests exercise HTTP requests through FastAPI's in-process `TestClient`. The counts include each parameterized decision and reading separately.

| Test in `test_api_e2e.py` (prefix `test_` omitted) | Cases | What the assertions establish |
| --- | ---: | --- |
| `auth_wallet_profile_and_global_logout` | 1 | Registration creates a zero wallet, passwords are hashed, JWT claims match, profile edits persist, logout revokes both sessions and inactive accounts lose access. |
| `driver_ownership_and_duplicate_egyptian_plate` | 1 | RBAC protects administration and other drivers' vehicles. Equivalent plates conflict on create/update. Owner CRUD works. |
| `threshold_and_type_specific_debit` | 1 | At 0.80 the seeded microbus opens the gate and pays 30 EGP. Wallet, ledger, recognition history and notification agree. Another driver cannot access or charge it. |
| `top_up_and_failed_payment` | 1 | Invalid top-ups fail. A 39.99 balance cannot pay a 40 EGP fee. The failed attempt and notification persist. Adding 0.01 permits one successful passage. |
| `unknown_and_low_confidence_do_not_charge` | 1 | An unknown plate closes the gate. A 0.7999 score queues review with the original text. Neither creates a debit. |
| `review_decisions_are_final_and_audited` | 2 | Approve and reject paths check admin permission, finality, reviewer, timestamps, original OCR, audit event and wallet effect. |
| `duplicate_window_is_scoped_to_vehicle_gate_and_time` | 1 | A repeat at the same gate is blocked. Another gate and a payment outside the cooldown permit a passage. |
| `simultaneous_passages_only_charge_once` | 1 | Two concurrent scans produce one debit and one blocked duplicate. |
| `payment_rolls_back_when_notification_cannot_be_saved` | 1 | A forced notification write failure rolls back the balance, ledger and recognition, cleans up the upload and allows a retry. |
| `concurrent_review_approval_commits_one_decision` | 1 | Competing approvals return 200 and 409. Exactly one toll and audit entry commit. |
| `upload_limits_and_protected_media` | 1 | Validates image content, byte/pixel caps, owner/admin access and private caching. Saved image has corrected orientation and stripped EXIF. |
| `production_upload_uses_ai_interface` | 1 | Production rejects demo logins and simulation parameters. An unassisted upload of a small blank image goes to review without payment. |
| `real_upload_keeps_plate_evidence_and_gates_payment` | 3 | Complete, partial and exception paths use controlled detector/OCR outputs. The test checks crop/overview dimensions, charge or review outcome, and file cleanup on an invalid gate. |
| `admin_vehicle_management_filters_and_reports` | 1 | Admin vehicle operations, exact plate/status/UTC filters, dashboard and reports agree with recorded tolls, top-ups and scans. |

## Schema, startup and integrity — 13 cases

| Tests in `test_database.py` (prefix `test_` omitted) | Cases | What the assertions establish |
| --- | ---: | --- |
| `sqlite_pragmas_on_each_connection`, `all_ten_tables_exist` | 2 | Two SQLite connections have WAL and foreign keys enabled. All ten named tables exist. |
| `seed_is_idempotent`, `simultaneous_startups_share_one_seed`, `seed_restores_a_missing_fee` | 3 | Repeat/parallel startup preserves balances and existing account hashes, avoids duplicate seed rows and restores a missing fee. |
| `seeded_accounts_have_valid_bcrypt_hashes` | 1 | Published demo credentials verify against bcrypt hashes. |
| `plate_normalization`, `duplicate_normalized_plate_is_rejected` | 2 | Egyptian character and digit variants converge. The database rejects duplicate canonical keys. |
| `driver_wallet_and_vehicle_relationships`, `every_toll_location_has_its_fees` | 2 | ORM ownership links resolve, and the four locations have the expected per-type fees. |
| `manual_review_preserves_original_ai_text` | 1 | A correction can be saved while the database protects the original AI text against overwrite. |
| `api_health_and_root`, `api_health_reports_unavailable_database` | 2 | Startup creates the schema. Root and healthy-database responses work. A failed database probe returns 503. |

## Interpreting the checks

The API tests establish transaction and access-control behavior using deterministic inputs. Image-level measurements come from the separate evaluator. Frontend verification here covers lint and the production bundle. Browser actions, role switching and downloading the exported CSV are covered by the live demo checklist.

The demo's balance sequence was also replayed through the backend services on a separate temporary database. Six scans, including the unassisted sample, the duplicate and two manual decisions, produced two successful 20 EGP tolls. The driver's balance went from 250 to 310 EGP after the 100 EGP top-up, and the report showed 40 EGP in revenue.

[API test source](../backend/tests/test_api_e2e.py) · [Database test source](../backend/tests/test_database.py) · [Image evaluation](AI_MODEL_DOCUMENTATION.md) · [Live demo checklist](DEMO_SCRIPT.md)
