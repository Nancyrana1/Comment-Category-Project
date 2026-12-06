# CommentIQ training and operations

CommentIQ has two prediction tasks:

| Task | Labels | Training data | Language |
|---|---|---|---|
| Sentiment | positive, neutral, negative | `backend/data/dataset_final.csv` (3,190 human-labelled rows) | Hinglish |
| Identity / target group | race, religion, gender, disability (one label per dimension) | `comment_train.csv` → `backend/data/identity/` (197,824 rows) | English |

The repository-level `comment_test.csv` has no labels and is not used for
evaluation. The numeric `label` column (0–3) in `comment_train.csv` is
undocumented and is **not** used as a sentiment label.

> There is currently no Hinglish identity-labelled dataset. English comments use
> the trained identity models; Hinglish comments use a bilingual keyword
> fallback (Roman Hindi + Devanagari).

## 1. Set up the backend

```powershell
cd D:\comment_category_prediction\backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example` and set at least:

```text
YOUTUBE_API_KEY=your-key
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
ALLOW_DEV_AUTH=true
```

Never commit a real `YOUTUBE_API_KEY`. If a key was previously committed or
shared, rotate it in Google Cloud Console.

## 2. Prepare the identity dataset

```powershell
.\venv\Scripts\python.exe scripts\prepare_identity_data.py
```

This normalises missing values to `none`, removes duplicate/empty comments and
writes:

```text
backend/data/identity/dataset.csv
backend/data/identity/train.csv
backend/data/identity/validation.csv
backend/data/identity/test.csv
```

Label spaces:

```text
race:        none, white, black, asian, latino, other
religion:    none, christian, muslim, jewish, hindu, buddhist, atheist, other
gender:      none, male, female, transgender, other
disability:  none, disability
```

## 3. Train the sentiment models (existing)

```powershell
.\venv\Scripts\python.exe scripts\train_all.py
```

Artifacts: `trained/tfidf_vectorizer.pkl`, `trained/tfidf_classifier.pkl`,
`trained/lstm_model.keras`, `trained/lstm_vocabulary.json`,
`trained/bert_model/`.

### Sentiment held-out results

The sentiment split is a 320-comment video-level holdout from
`data/dataset_final.csv`:

| Model | Accuracy | Macro F1 | Weighted F1 |
|---|---|---|---|
| TF-IDF | 0.703 | 0.672 | 0.707 |
| LSTM | 0.678 | 0.635 | 0.674 |
| BERT | 0.64 | 0.60 | 0.64 |
| Rule-based | 0.581 | 0.469 | 0.537 |

The BERT head was rebuilt from frozen-encoder pooler features after the shipped
classifier collapsed to predicting `positive`. It is a working baseline, not a
full fine-tune; TF-IDF and LSTM are stronger on this dataset.

## 4. Train the identity models

TF-IDF is the fast default and should be trained first:

```powershell
.\venv\Scripts\python.exe scripts\train_identity.py --model tfidf
```

LSTM (shared encoder, four softmax heads). On a CPU-only machine, cap the rows:

```powershell
.\venv\Scripts\python.exe scripts\train_identity.py --model lstm --sample 60000 --epochs 6
```

BERT (shared multilingual encoder, four linear heads). It is the heaviest
option. On a CPU-only machine the practical run freezes the full encoder, uses
64-token sequences and a capped sample. This produces a usable artifact, but it
is **not** a full fine-tune:

```powershell
$env:IDENTITY_BERT_FREEZE_LAYERS="12"
$env:IDENTITY_BERT_MAX_LENGTH="64"
.\venv\Scripts\python.exe scripts\train_identity.py --model bert --sample 1500 --epochs 1 --batch-size 8
```

On a GPU (or a machine with more RAM) unfreeze some encoder layers and train on
more rows, for example `--sample 12000 --epochs 2` with
`IDENTITY_BERT_FREEZE_LAYERS=8`.

All three:

```powershell
.\venv\Scripts\python.exe scripts\train_identity.py --model all
```

Useful environment variables:

```text
IDENTITY_LSTM_SAMPLE=0            # 0 = all training rows
IDENTITY_LSTM_EPOCHS=6
IDENTITY_LSTM_BATCH_SIZE=128
IDENTITY_BERT_SAMPLE=12000
IDENTITY_BERT_VALIDATION_SAMPLE=2000
IDENTITY_BERT_EPOCHS=1
IDENTITY_BERT_BATCH_SIZE=8
IDENTITY_BERT_FREEZE_LAYERS=8
IDENTITY_BERT_BASE=backend/trained/bert_model
IDENTITY_BERT_MAX_LENGTH=64
IDENTITY_MIN_CONFIDENCE=0.8
IDENTITY_OTHER_MIN_CONFIDENCE=0.95
IDENTITY_KEYWORD_MIN_CONFIDENCE=0.4
IDENTITY_KEYWORD_OTHER_MIN_CONFIDENCE=0.6
IDENTITY_KEYWORD_ASSIST=true
```

Identity artifacts:

```text
trained/identity_tfidf_vectorizer.pkl
trained/identity_tfidf_models.pkl
trained/identity_lstm_model.keras
trained/identity_lstm_vocabulary.json
trained/identity_bert/identity_config.json
trained/identity_bert/model.pt
trained/identity_bert/tokenizer.json (and tokenizer config)
```

Training prints per-dimension precision, recall and F1 on the held-out split.
Treat these as first-check numbers, not a guarantee for unseen channels.

### Reproduced held-out results

The identity test split has 19,783 rows. Accuracy is dominated by the `none`
class, so macro F1 is the better signal for rare groups.

| Model (training size) | Race acc / macro F1 | Religion | Gender | Disability |
|---|---|---|---|---|
| TF-IDF (158k rows) | 0.94 / 0.60 | 0.97 / 0.56 | 0.92 / 0.56 | 0.98 / 0.71 |
| LSTM (60k rows, 6 epochs) | 0.79 / 0.32 | 0.75 / 0.21 | 0.77 / 0.30 | 0.93 / 0.56 |
| BERT (1.5k rows, frozen encoder) | 0.84 / 0.16 | 0.80 / 0.13 | 0.71 / 0.19 | 0.98 / 0.50 |

TF-IDF is the recommended default. The LSTM adds sequence context but is less
precise on rare groups. The capped CPU BERT head is experimental: its own
labels are conservative, so keyword assist fills in clear group mentions.

These are raw model scores. At inference the API also applies confidence
calibration and the text-context guard. On the same TF-IDF test split this
raises overall accuracy (race 0.964, religion 0.970, gender 0.947, disability
0.987) but lowers macro F1 for race/religion because uncertain and `other`
labels are suppressed. The guard changes about 4% of labels.

## 5. Run the app

Backend (from `backend/`):

```powershell
.\venv\Scripts\python.exe -m uvicorn main:app --reload
```

Frontend (from `commentiq-frontend/`):

```powershell
npm install
npm run dev
```

Set `VITE_API_URL` in `commentiq-frontend/.env` if the backend is not on
`http://127.0.0.1:8000`.

## 6. Personal space and authentication

Analyses are stored in SQLite at `backend/data/commentiq.db` by default. Set
`DATABASE_PATH` to override it. Tables:

```text
users(id, email, created_at)
analyses(id, user_id, video_id, video_url, video_title, model, identity_model,
         total_comments, result_json, created_at)
```

Every saved analysis contains the full prediction payload, so the dashboard can
re-open a video without calling YouTube again.

Auth uses a single entry point: the navbar shows **Sign in**, and `/login` asks
whether you are a returning user or a first-time user. The same page renders the
Clerk sign-in or sign-up form, so there is no separate signup button in the
marketing UI. `/signup` is kept as a compatibility route and opens the
create-account tab.

Production auth: set `CLERK_JWKS_URL` (or `CLERK_ISSUER`) and
`ALLOW_DEV_AUTH=false`. The frontend sends the Clerk session token in the
`Authorization` header. The `X-User-Id` development fallback is accepted only
when no JWKS URL is configured and `ALLOW_DEV_AUTH=true`; setting a JWKS URL
disables it automatically. The local `.env` uses the Clerk development instance
and must be replaced with production credentials before deployment.

Anonymous analyses are allowed from the landing page but are not saved. Signing
in on `/dashboard` saves every analysis and shows it in "My video space".

## 7. API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Health |
| GET | `/health` | Health + model availability |
| GET | `/models` | Sentiment and identity artifact availability |
| POST | `/analyze` | Fetch comments and return sentiment + identity predictions |
| GET | `/comments/{video_id}` | Raw comment list |
| GET | `/analyses` | Current user's saved videos |
| GET | `/analyses/{id}` | Full saved analysis |
| DELETE | `/analyses/{id}` | Delete a saved analysis |
| GET | `/report` | Collected-video exploratory report |
| POST | `/contact` | Contact form (prints only; not persisted/emailed) |

`POST /analyze` body:

```json
{ "url": "https://www.youtube.com/watch?v=...", "model": "rule_based" }
```

`model` is one of `rule_based`, `tfidf`, `lstm`, `bert`. The response keeps the
legacy `positive_percentage` / `neutral_percentage` / `negative_percentage`
fields and adds:

```json
{
  "sentiment": { "counts": {}, "percentages": {} },
  "identity": {
    "race": { "counts": {}, "percentages": {}, "sentiment_by_group": {} },
    "religion": {},
    "gender": {},
    "disability": {},
    "targets": []
  },
  "comments": [
    {
      "text": "...",
      "sentiment": { "label": "negative", "confidence": 0.91 },
      "identity": {
        "race": { "label": "black", "confidence": 0.88, "method": "tfidf" },
        "religion": { "label": "none", "confidence": 0.99, "method": "tfidf" },
        "gender": { "label": "none", "confidence": 0.97, "method": "tfidf" },
        "disability": { "label": "none", "confidence": 0.99, "method": "tfidf" }
      }
    }
  ]
}
```

## 8. Known limitations

- Identity labels show references to a group, not hate speech, intent, or a
  commenter's actual identity.
- Trained identity heads are conservative, so clear bilingual keywords fill in
  `none` predictions (`IDENTITY_KEYWORD_ASSIST`). Set it to `false` to see the
  raw model output.
- A text-context guard drops color uses such as “black screen” or “white noise”
  and gender labels without gendered wording. It reduces obvious false
  positives but can miss implicit references.
- The `other` identity class is a noisy catch-all and is only surfaced above
  0.95 confidence (`IDENTITY_OTHER_MIN_CONFIDENCE`).
- The capped CPU BERT identity head was trained on 1,500 rows with a frozen
  encoder. It is an experimental artifact, not a full fine-tune; use TF-IDF or
  keyword-assisted mode for higher recall.
- The sentiment models are trained on Hinglish comments. They run on English
  text too, but English sentiment scores are less validated.
- Hinglish identity uses keywords only; it will miss sarcasm, spelling variants
  and implicit references.
- `comment_train.csv` identity columns are English. Missing identity values are
  treated as `none`, which can add label noise.
- BERT identity training on CPU is slow and memory-hungry. The default sample is
  a practical compromise; retrain with more rows on a GPU for production.
- The `/contact` route still only prints submissions.
- Model scores must be reproduced with the commands above before making public
  accuracy claims.

## 9. Attribution

`backend/data/dataset_final.csv` is adapted from the
[Hinglish YouTube Comments Sentiment Dataset](https://huggingface.co/datasets/shae2977/hinglish-youtube-sentiments-dataset/tree/84abda5e30d082a66c251fc46513cb89ce866cbb)
by shae2977, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain this
attribution and licence when redistributing the dataset.

The identity annotations come from the repository-level `comment_train.csv`.
Document its source and licence before redistributing derived identity data.
