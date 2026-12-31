---
title: CommentIQ API
emoji: 💬
colorFrom: green
colorTo: gray
sdk: gradio
sdk_version: 6.34.0
python_version: '3.12'
app_file: app.py
pinned: false
---

# CommentIQ API

FastAPI backend for [CommentIQ](https://commentiq-app.vercel.app), served from
this Hugging Face Space on ZeroGPU hardware. All model inference is forced to
CPU so predictions match local runs (rule-based, TF-IDF, LSTM and BERT).

- All model artifacts are mounted read-only from `NANCYRANA/commentiq-models`
  at `/app/trained` and loaded once at container start.
- SQLite history is stored at `DATABASE_PATH` and backed up to the private
  dataset repo configured in `HF_DATA_REPO`.
- The `@spaces.GPU` function is an unused startup probe required by ZeroGPU.
