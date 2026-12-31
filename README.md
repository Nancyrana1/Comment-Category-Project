# CommentIQ

**Live site:** <https://commentiq-app.vercel.app>  
**API:** <https://nancyrana-commentiq-api.hf.space>  
(Mirror: <https://commentiq-frontend.vercel.app> — both Vercel domains serve the same deployment.)

CommentIQ analyzes public YouTube comments for **sentiment** and **identity /
target-group references**, and keeps each user's analyzed videos in a private
personal space. It supports English and Hinglish comments, and **TF-IDF is the
default model** (shown as “Recommended”). The landing page includes a one-click
“Try a sample Hinglish video” analysis; only signed-in analyses are saved.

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

## Deployment (current live setup)

The site is hosted entirely on free tiers — no credit card and no paid usage.

| Piece | Host | URL |
|---|---|---|
| Frontend (React/Vite) | Vercel | <https://commentiq-app.vercel.app> (alias, production) |
| Frontend default domain | Vercel | <https://commentiq-frontend.vercel.app> |
| API (FastAPI, all 4 models) | Hugging Face ZeroGPU Space `NANCYRANA/commentiq-api` | <https://nancyrana-commentiq-api.hf.space> |
| Model artifacts (~1.4 GB) | Public HF model repo `NANCYRANA/commentiq-models`, mounted at `/app/trained` | — |
| SQLite history backups | Private HF dataset repo `NANCYRANA/commentiq-data` | — |

> Note: `commentiq.vercel.app` was already claimed by a different project, so
> the clean production alias is `commentiq-app.vercel.app`.

### Backend on Hugging Face Spaces

`backend/hf_space/app.py` is the Space entry point. It starts uvicorn on port
7860, sends the ZeroGPU startup report, restores SQLite history from
`NANCYRANA/commentiq-data`, warms all models once, then serves FastAPI.

- All four models (rule-based, TF-IDF, LSTM, BERT) run on **CPU only** inside the
  Space, using the same preprocessing, saved artifacts and pinned library
  versions as local training. BERT is forced to CPU so ZeroGPU's emulated CUDA
  never changes predictions. Parity with local runs was verified on 200
  comments: 0 sentiment mismatches and 0 identity mismatches for every model.
- Requests are capped at 200 comments (`MAX_COMMENTS_PER_REQUEST`, fetched in
  relevance order), and transformer inputs are truncated (128 tokens for
  sentiment, 64 for identity).
- SQLite history at `/tmp/commentiq/commentiq.db` is restored on container
  start and uploaded back to `NANCYRANA/commentiq-data` after each write
  (`/analyze`, `/analyses*`, `/contact`).
- The `/analyze` response includes `thumbnail`, `total_video_comments` and
  `comment_order` so the UI can identify the video and state the comment scope
  (“Top 200 comments by relevance · ~N total comments on YouTube”).
- Necessary Space secrets: `YOUTUBE_API_KEY`, `CLERK_ISSUER`, `CLERK_JWKS_URL`,
  `HF_TOKEN`. Variables include
  `CORS_ORIGINS=https://commentiq-app.vercel.app,https://commentiq-frontend.vercel.app,http://localhost:5173,http://127.0.0.1:5173`,
  `ALLOW_DEV_AUTH=false`, `PRELOAD_MODELS=1`, `DATABASE_PATH=/tmp/commentiq/commentiq.db`.

Deploy backend code (the script uploads `main.py`, `auth.py`, `storage.py`,
`contact_email.py`, `models/`, `services/`, `utils/`, `data/raw_comments.csv`
and the `hf_space/` files in one commit):

```powershell
cd backend
.\venv\Scripts\python.exe deploy_hf_space.py --code
```

`--models` re-uploads `backend/trained/` to the model repo; omit it unless model
artifacts change. After a restart `/health` reports all 8 model flags `true`
(about 35 seconds).

### Frontend on Vercel

```powershell
cd commentiq-frontend
vercel --prod --yes `
  --build-env "VITE_API_URL=https://nancyrana-commentiq-api.hf.space" `
  --build-env "VITE_CLERK_PUBLISHABLE_KEY=<clerk publishable key>"
vercel alias set <new-production-deployment-url> commentiq-app.vercel.app
```

If the frontend domain changes, update `CORS_ORIGINS` on the Space (Space
settings → Variables and secrets) so browser requests are allowed.

The repository still contains the earlier `start-public-demo.ps1` (PC + tunnel)
and `backend/modal_app.py` (Modal) scripts for reference, but neither is used by
the live site.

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
