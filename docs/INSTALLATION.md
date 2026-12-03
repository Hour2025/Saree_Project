# Windows installation

Use two PowerShell windows opened at the repository root. The API runs on port 8000 and the Arabic React app on port 5173. Commands below use the virtual environment's interpreter explicitly, so activation is optional.

## 1. Check Python and Node.js

Install a 64-bit Python with `venv` and pip, and Node.js with npm. The backend verification used Python 3.13.7. Python 3.11 is also an option for an environment with compatible PyTorch and EasyOCR wheels. The installed Vite package accepts Node 20 from 20.19.0 within that major, or Node 22.12.0 and newer. If the Windows Python launcher is unavailable, use your installed `python.exe` in place of `py -3.13`.

```powershell
py -3.13 --version
node --version
npm.cmd --version
```

## 2. Prepare the backend

Run in the first window. On a fresh checkout create the venv. On a machine with a working `backend/venv`, reuse it and skip the creation command.

```powershell
cd backend
py -3.13 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m pip install numpy opencv-python-headless
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

OpenCV and NumPy are imported by the detector and by three tests. They are separate from `requirements.txt`. For live OCR also install EasyOCR into the **same environment that starts Uvicorn**. Its CPU reader loads Arabic and English models on first use. Allow time for the model download or prepare the reader on this machine before the demo.

```powershell
.\venv\Scripts\python.exe -m pip install easyocr
.\venv\Scripts\python.exe -c "import easyocr; easyocr.Reader(['ar','en'], gpu=False); print('OCR ready')"
```

For an activated prompt, run `.\venv\Scripts\Activate.ps1`. All `python.exe` commands in this guide also work without activation. A venv copied from another PC may still point to the original Python installation. In that case create a fresh venv under a new name and substitute its path in the commands.

## 3. Configure the API

Edit `backend/.env`. Use these settings for the local demonstration. Generate a secret once with the command below and paste its output as the value of `SECRET_KEY`.

```powershell
.\venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```

```dotenv
APP_ENV=development
DATABASE_URL=sqlite:///./saree.db
FRONTEND_URL=http://localhost:5173
SECRET_KEY=
ACCESS_TOKEN_EXPIRE_MINUTES=60
CONFIDENCE_THRESHOLD=0.80
```

A blank secret generates a new signing key per process. Setting a persistent secret keeps sessions valid across restarts until expiry or logout. Without `APP_ENV` the application defaults to `production`. Set `development` for the published demo credentials and optional simulated readings. The relative database URL resolves from the API's working directory. Start Uvicorn inside `backend/` every time.

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

On startup FastAPI creates missing tables and seeds missing accounts, vehicles, toll locations and fees. It preserves existing balances. SQLite runs locally. The API stores images under `backend/storage/` by default. Check for `status` and `database` both equal to `healthy`. [API health](http://127.0.0.1:8000/api/health) · [Swagger UI](http://127.0.0.1:8000/docs)

## 4. Start the frontend

In the second window, from the repository root, install the versions resolved by the frontend lockfile.

```powershell
cd frontend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Set `VITE_API_URL=http://127.0.0.1:8000` in `frontend/.env`. The client appends `/api/...` to this origin. Restart Vite after changing it. If you choose another frontend origin, set `FRONTEND_URL` to the same origin in the backend configuration and restart the API. Open the [landing page](http://localhost:5173).

## 5. Confirm the installation

Open the landing page, select a toll and check its fees, then sign in using a demo account from the README. Run these checks in separate terminals from the directories shown.

| Working directory | Command | Result to look for |
| --- | --- | --- |
| `backend/` | `.\venv\Scripts\python.exe -m pytest tests -v` | 30 tests pass |
| `frontend/` | `npm.cmd run lint` | Oxlint exits successfully |
| `frontend/` | `npm.cmd run build` | Vite writes `dist/index.html` and assets |
| `backend/` | `.\venv\Scripts\python.exe scripts/evaluate_ai.py` | Per-image detector, OCR and timing followed by the sample summary |

If the landing page loads but fee data fails, check the API health URL, the two origins and the API terminal. If demo login returns 401, check `APP_ENV` and the credentials. Use the Vite **dev** server for the simulation controls. A production build omits those controls.

[Demo accounts and documentation index](../README.md) · [ANPR dependencies and weights](AI_MODEL_DOCUMENTATION.md) · [Verification results](TESTING_REPORT.md)
