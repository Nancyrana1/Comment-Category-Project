# CommentIQ

Link ---  https://commentiq-frontend.vercel.app

CommentIQ analyzes public YouTube comments for **sentiment** and **identity /
target-group references**, and keeps each user's analyzed videos in a private
personal space.

## What it predicts

**Sentiment** (Hinglish and English text): positive, neutral, negative. The
trained sentiment models are fitted on the Hinglish dataset; English sentences
use the same models, so their scores can be less reliable than on Hinglish.

**Identity dimensions** (one label per dimension per comment):

| Dimension | Labels |
|---|---|
| Race | none, white, black, asian, latino, other |
| Religion | none, christian, muslim, jewish, hindu, buddhist, atheist, other |
| Gender | none, male, female, transgender, other |
| Disability | none, disability |

Identity labels describe which group a comment references or targets. They are
**not** hate-speech, intent, or "this person is X" labels.

## Models

- **Rule-based** — bilingual keywords, emoji and negation for sentiment;
  bilingual identity keyword fallback.
- **TF-IDF + Logistic Regression** — fast trained baseline for both tasks.
- **Bidirectional LSTM** — shared encoder with four identity heads.
- **Multilingual BERT** — transformer baseline for both tasks (heaviest; the
  sentiment head is rebuilt on frozen-encoder features).

## Architecture

```text
commentiq-frontend/  React + Vite + Tailwind + Recharts + Clerk
backend/             FastAPI, scikit-learn, TensorFlow, PyTorch/Transformers
  main.py            routes, analysis orchestration, persistence
  auth.py            Clerk JWT verification + local dev fallback
  storage.py         SQLite personal space (users + saved analyses)
  models/            sentiment models + identity_model.py
  services/youtube/  YouTube URL parsing + comment collection
  scripts/           data prep and training
  trained/           model artifacts
```

## Quick start

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
# set YOUTUBE_API_KEY and CORS_ORIGINS in backend/.env
.\venv\Scripts\python.exe -m uvicorn main:app --reload
```

```powershell
cd commentiq-frontend
npm install
npm run dev
```

Open the app, choose **Sign in**, and use the same page to create an account or
sign back in. Paste a YouTube URL and the analysis is saved to "MY VIDEO SPACE".
The landing page also supports a quick anonymous preview.

The frontend sends the Clerk session token in the `Authorization` header. The
backend verifies it against `CLERK_JWKS_URL`/`CLERK_ISSUER`; the `X-User-Id`
fallback is only accepted when `ALLOW_DEV_AUTH=true` **and** no JWKS URL is
configured. The local `.env` points at the Clerk development instance — replace
it with your production instance and set `ALLOW_DEV_AUTH=false` before
deploying.

## Deployment

Frontend (Vercel): <https://commentiq-frontend.vercel.app>

### Backend on the demo PC (current live setup)

The Modal workspace is currently disabled after reaching its credit limit, so
the live frontend is pointed at the full-model backend running on the demo PC
through a Cloudflare quick tunnel:

```powershell
.\start-public-demo.ps1
```

The script starts `uvicorn` on port 8000 if it is not already running, opens a
quick tunnel, waits for `/health`, and redeploys Vercel with the new
`VITE_API_URL`. It needs `backend\.env`, the backend venv, an installed
`cloudflared` (downloaded to `tools\` on first use), and a logged-in Vercel CLI.
Keep the PC on and awake while the site is being reviewed. After a reboot run
the script again; the tunnel URL changes on every run.

### Permanent backend on Modal (prepared)

`backend/modal_app.py` packages the same backend as a serverless CPU container
on Modal:

- All model artifacts are stored in the `commentiq-models` Modal Volume, mounted
  at `/app/trained` and loaded once when a container starts. The same pinned
  library versions as local training are installed in the image, so predictions
  match local runs (verified by `modal run modal_app.py`).
- Saved videos and users live in SQLite on the `commentiq-data` Volume at
  `/app/data/commentiq.db`; the volume is committed after write requests.
- The container scales to zero when idle and wakes on the next request (cold
  start is about 45 seconds while the models load).
- Requests are capped at 200 comments (`MAX_COMMENTS_PER_REQUEST`), and
  transformer inputs are truncated (128 tokens for sentiment, 64 for identity).

Update the backend after changing code or model artifacts:

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install modal
.\venv\Scripts\modal.exe token new          # once per machine
.\venv\Scripts\modal.exe secret create commentiq-secrets --from-dotenv .env --force
.\venv\Scripts\modal.exe deploy modal_app.py
```

To replace model artifacts, upload the contents of `backend/trained` into the
root of the `commentiq-models` volume so `modal volume ls commentiq-models`
lists `bert_model`, `identity_bert`, `tfidf_vectorizer.pkl` and the other
artifacts directly (not under a nested `trained/` folder).

Update the frontend:

```powershell
cd commentiq-frontend
vercel --prod --yes `
  --build-env "VITE_API_URL=https://nancyrana0341--commentiq-api.us-east.modal.run" `
  --build-env "VITE_CLERK_PUBLISHABLE_KEY=<clerk publishable key>"
```

(Replace `VITE_API_URL` with the Modal URL or the active tunnel URL.)

Set `CORS_ORIGINS` in `modal_app.py` if the frontend domain changes. If you
rotate `YOUTUBE_API_KEY`, update the Modal secret and redeploy.

## Data and training

See [`backend/TRAINING.md`](backend/TRAINING.md) for the full pipeline.

```powershell
cd backend
.\venv\Scripts\python.exe scripts\prepare_identity_data.py
.\venv\Scripts\python.exe scripts\train_identity.py --model tfidf
.\venv\Scripts\python.exe scripts\train_identity.py --model lstm --sample 60000 --epochs 6
.\venv\Scripts\python.exe scripts\train_identity.py --model bert --sample 1500 --epochs 1
```

The checked-in BERT identity artifact is a CPU-capped run: frozen encoder,
64-token sequences and 1,500 rows. It is experimental; TF-IDF is the recommended
default.

Sentiment models keep the original training entry point:

```powershell
.\venv\Scripts\python.exe scripts\train_all.py
```

## Tests

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest tests -q
```

```powershell
cd commentiq-frontend
npm run build
npm run lint
```

## Important limitations

- There is no Hinglish identity-labelled dataset yet; Hinglish identity
  predictions use a keyword fallback.
- The sentiment models are trained on Hinglish comments. They also run on
  English text, but English sentiment scores are less validated.
- The English identity models are trained on `comment_train.csv`; its numeric
  label 0–3 is undocumented and ignored.
- Identity output has a small text-context guard: color uses such as “black
  screen” and “white noise” are not treated as race, and gender labels need
  gendered wording. Implicit references can be missed.
- The `other` identity class is a noisy catch-all and is only shown above 0.95
  confidence.
- BERT sentiment uses a rebuilt classifier head on frozen-encoder features. It
  works as a baseline (about 64% on the 320-comment holdout) but is weaker than
  TF-IDF and LSTM. Full BERT fine-tuning needs a GPU.
- `/contact` logs submissions and sends an email only when `SMTP_USER` and
  `SMTP_PASSWORD` (and optionally `SMTP_HOST`, `SMTP_PORT`, `CONTACT_TO_EMAIL`)
  are configured in the environment; otherwise it returns success without
  emailing.
- Never commit a real YouTube API key. Rotate any key that has been shared.
