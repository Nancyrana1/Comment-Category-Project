---
title: CommentIQ API
emoji: 💬
colorFrom: green
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# CommentIQ API

FastAPI backend for CommentIQ: YouTube comment collection, sentiment analysis,
and four-dimension identity analysis (race, religion, gender, disability).

## Models

- Rule-based sentiment (always on)
- TF-IDF sentiment
- LSTM sentiment (TensorFlow/Keras)
- BERT sentiment (PyTorch + Transformers)
- TF-IDF, LSTM and BERT identity models

## Configuration

Set these in **Settings → Variables and secrets**:

| Name | Type | Example |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | secret | YouTube Data API v3 key |
| `CLERK_ISSUER` | variable | `https://your-instance.clerk.accounts.dev` |
| `CLERK_JWKS_URL` | variable | `https://your-instance.clerk.accounts.dev/.well-known/jwks.json` |
| `ALLOW_DEV_AUTH` | variable | `false` |
| `CORS_ORIGINS` | variable | `https://your-frontend.vercel.app` |
| `DATABASE_PATH` | variable | `/app/data/commentiq.db` |

SQLite storage on a free/PRO Space is ephemeral: it resets when the Space is
rebuilt or restarted.
