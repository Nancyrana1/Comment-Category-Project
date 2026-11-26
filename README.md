# Comment Category Project

A full-stack machine-learning project for analyzing YouTube comments. The planned application combines a Python API and NLP models with a React dashboard so users can explore comment-level sentiment and category insights.

> **Project status:** Early development / backend scaffold. The current `backend/main.py` exposes a health-check route and an `/analyze` placeholder. The analysis route currently returns sample values; it does not yet fetch or classify live YouTube comments.

## Project overview

The intended workflow is:

1. A user submits a YouTube video URL through the frontend.
2. The backend retrieves comments for that video.
3. Text preprocessing prepares comments for analysis.
4. NLP models (planned options include TF-IDF and Word2Vec-based approaches) generate sentiment/category insights.
5. The dashboard presents aggregate results and summaries.

The workflow above describes the project direction. Not all stages are implemented in the current repository snapshot.

## Current implementation

| Area | Current state |
| --- | --- |
| FastAPI application | Basic app in `backend/main.py` |
| Health check | `GET /` returns a backend-running message |
| Analysis endpoint | `POST /analyze` accepts a `url` field and returns placeholder metrics |
| Text preprocessing | `backend/utils/preprocess.py` exists but is currently empty |
| YouTube comment retrieval | Imported by the API, but the referenced service module is not present yet |
| Sentiment model | Imported by the API, but the referenced model module is not present yet |
| React dashboard | Part of the intended full-stack design; frontend source is not included in the current repository snapshot |

## Repository structure

```text
Comment-Category-Project/
└── backend/
    ├── main.py
    └── utils/
        └── preprocess.py
```

The repository currently also contains a committed local Python virtual environment under `backend/venv/`. Virtual environments are machine-specific and should not be committed; see the cleanup note below.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/Nancyrana1/Comment-Category-Project.git
cd Comment-Category-Project
```

### 2. Create and activate a virtual environment

**Windows (PowerShell):**

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install the backend dependencies

```bash
python -m pip install --upgrade pip
python -m pip install fastapi "uvicorn[standard]"
```

### 4. Run the API

From the repository root:

```bash
uvicorn backend.main:app --reload
```

The current application imports `models.tfidf_model` and `services.youtube`, which are not present in the repository snapshot. Those modules must be implemented (or the imports temporarily removed) before the API can start successfully. The command above documents the intended launch command; it is not yet a verified working run.

When the missing modules are added, the interactive API documentation will be available at:

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## API endpoints

### `GET /`

A basic health-check endpoint.

Example response:

```json
{
  "message": "Backend is running"
}
```

### `POST /analyze`

Accepts a JSON request containing a YouTube video URL.

Request body:

```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID"
}
```

The current implementation returns hard-coded placeholder values rather than analyzing the supplied URL:

```json
{
  "total_comments": 120,
  "positive_percentage": 72.5
}
```

These values are illustrative only and should not be treated as real analysis results.

## Planned improvements

- Implement reliable YouTube comment retrieval and handle unavailable or restricted videos.
- Add text cleaning, normalization, and preprocessing.
- Implement and evaluate the planned NLP models (including TF-IDF and Word2Vec approaches).
- Replace the placeholder `/analyze` response with real model predictions and meaningful metrics.
- Add input validation, API error handling, and tests.
- Build and connect the React dashboard.
- Document model evaluation, supported inputs, and deployment instructions.

## Development notes

- Do not commit virtual environments, cache files, model artifacts, secrets, or local environment files.
- Add dependencies to a tracked dependency file (for example, `backend/requirements.txt`) as the backend implementation becomes complete.
- Keep API responses and frontend expectations documented together as the application evolves.

### Virtual-environment cleanup

A local virtual environment is currently tracked under `backend/venv/`. The new `.gitignore` prevents future untracked virtual-environment files from being added, but it does **not** remove files that Git already tracks. After checking that the environment is not needed in the repository, remove it from version control with:

```bash
git rm -r --cached backend/venv
git commit -m "Remove committed virtual environment"
```

## Contributing

Contributions and suggestions are welcome. Please open an issue to discuss substantial changes, or submit a pull request with a clear description of the change and relevant test results.

## License

No license file is currently present in this repository. Unless a license is added, reuse and redistribution are not granted by an open-source license.
