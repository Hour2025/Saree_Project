# System architecture

Saree’ records a toll passage from an uploaded vehicle image. FastAPI returns a gate decision to the Arabic driver portal and makes the underlying evidence available to authorized reviewers. The demonstration represents the barrier with a software decision. Its payment boundary is the local wallet ledger.

## Components and boundaries

| Component | Code in this repository | Responsibility |
| --- | --- | --- |
| Browser | `frontend/src/App.jsx`, `frontend/src/pages/`, `frontend/src/layouts/` | React Router separates public pages and the driver and admin portals. Tailwind styles the RTL interface. |
| API client | `frontend/src/services/api.js`, `authService.js`, `driverService.js` and `adminService.js` in the same directory | Axios sends JSON, multipart images and authenticated media requests to `VITE_API_URL`. The browser renders report charts and exports filtered transactions as CSV. |
| Session | `frontend/src/context/AppContext.jsx`, `backend/app/core/security.py`, `backend/app/api/dependencies.py` | React restores the user from the bearer token. FastAPI verifies the HS256 signature, expiry, active user, role and token version. Logout increments that version for the account. |
| HTTP and validation | `backend/app/main.py`, `backend/app/api/routes/`, `backend/app/schemas/` | FastAPI starts the database, configures CORS, mounts the routers under `/api` and validates inputs and response shapes with Pydantic. |
| Image analysis | `backend/app/ai/recognition_service.py` and its preprocessing, detector and OCR modules | An in-process Python call returns the raw and normalized text, confidence, elapsed time and available image paths. This layer can also run in the standalone evaluator. |
| Passage and review | `backend/app/services/recognition_service.py`, `payment_service.py` and `review_service.py` in the same directory | Apply the review threshold, find the vehicle, check ownership and the recent payment window, price the passage and commit its outcome. |
| Persistence and reports | `backend/app/database/`, `backend/app/models/`, `backend/app/services/report_service.py` | SQLAlchemy sessions read and write the ten SQLite tables. Reports aggregate recognition records, reviews and ledger entries. |
| Image storage | `backend/app/services/media_service.py`, `backend/app/api/routes/media.py`, `frontend/src/components/RecognitionImages.jsx` | Store re-encoded originals and available evidence as files. Resolve an authenticated request against a visible recognition record before streaming the bytes. |

## From an upload to a gate decision

```mermaid
flowchart TD
    Driver["Driver portal"] -->|"JWT + image + toll ID"| API["FastAPI upload route"]
    API -->|"validate and re-encode"| Files["Protected image storage"]
    API -->|"source path"| AI["OpenCV or YOLO detection, then EasyOCR"]
    AI -->|"crop and annotated view when available"| Files
    AI -->|"text, completeness, confidence, time"| Decide["Recognition service"]
    Decide -->|"uncertain"| Queue["Pending manual review"]
    Decide -->|"accepted"| Match["Match normalized plate"]
    Match -->|"unknown"| Closed["CLOSED"]
    Match -->|"authorized match"| Pay["Duplicate check, fee and wallet"]
    Pay -->|"successful debit"| Open["OPEN"]
    Pay -->|"recent payment or insufficient balance"| Closed
    Queue -->|"PENDING_REVIEW"| DB[("SQLite WAL")]
    Open --> DB
    Closed --> DB
    Admin["Admin portal"] -->|"approve correction"| Match
    Admin -->|"reject pending review"| Closed
    DB -->|"committed decision via FastAPI"| Driver
    DB -->|"reports and review history via FastAPI"| Admin
    Files -->|"authorized media route"| Admin
```

1. The browser authenticates through `/api/auth/login` and stores `saree.access_token` in local storage. Subsequent protected calls carry `Authorization: Bearer …`. The public toll list supplies current gate IDs and fees.
2. The upload route validates the image, corrects EXIF orientation and saves it with a generated name. The engine finishes image analysis **before** the recognition service reserves SQLite's writer. The HTTP response carries the result of this request.
3. The recognition service checks the active toll. An uncertain reading creates a recognition record and one pending review. An accepted reading uses the normalized key. A driver's match to another owner's vehicle returns 403. An admin can process a match for the owner.
4. For a match, a previous successful toll payment by the same vehicle at the same location within the cooldown blocks a second debit. Otherwise the service obtains the fee for that location and vehicle type, checks the owner's wallet and records the outcome below.
5. On approval the reviewer supplies a corrected plate. The service runs the same match and payment rules. Rejection closes the gate. The review decision, reviewer, time, audit event and any resulting debit commit together. A second decision on the same review returns 409.

| Condition | Recognition status | Gate decision | Ledger effect |
| --- | --- | --- | --- |
| Incomplete, empty, erroneous or low-confidence read | `PENDING_REVIEW` | `PENDING_REVIEW` | Pending review. No toll entry yet. |
| Accepted plate has no registered vehicle | `UNKNOWN_VEHICLE` | `CLOSED` | No toll entry |
| Recent successful charge for this vehicle and gate | `DUPLICATE_BLOCKED` | `CLOSED` | No second toll entry |
| Balance below fee | `FAILED` | `CLOSED` | Failed toll entry with reason and owner notification. Balance stays at its previous value. |
| Successful payment | `AUTO_MATCHED` | `OPEN` | Debit, successful toll entry and owner notification |
| Reviewer rejects | `FAILED` | `CLOSED` | Review and audit event only |

## Consistency, visibility and reporting

SQLite's `BEGIN IMMEDIATE` reserves the writer before balance and duplicate checks. The database commit covers the recognition, payment, balance and notification. On write failure the service rolls back, and the upload path cleans up its generated files. Top-ups similarly credit the wallet and insert one successful `TOP_UP` in a single commit.

Drivers see records whose `user_id` matches their account. When a known vehicle is charged, the recognition is assigned to its owner. Admins can see all recognition records. Protected images follow the same rule. The frontend requests the bytes with Axios and displays a temporary object URL.

Revenue sums successful `TOLL_PAYMENT` amounts. Traffic counts open gate decisions. The admin dashboard's daily series covers the last seven UTC dates. The reports page compares scans and passages per gate. Confidence statistics include stored simulated scans when the demo mode is used.

[Database design](DATABASE_DESIGN.md) · [HTTP API](API_DOCUMENTATION.md) · [Recognition pipeline and measurements](AI_MODEL_DOCUMENTATION.md)
