"""Preload model artifacts once per container.

The prediction modules already cache their loaded models in module globals.
This helper simply triggers those loaders at container startup so the first
request does not pay the load cost (used by the hosted deployments).

Important: all PyTorch / Transformers models are loaded before any TensorFlow
model. On Linux (including the Hugging Face ZeroGPU container), importing
Transformers *after* TensorFlow has initialized hangs or crashes the process,
while loading PyTorch models first and then TensorFlow works reliably.
"""

from __future__ import annotations

import importlib
import time

_TARGETS = (
    ("sentiment_tfidf", "models.tfidf_model", "load_model"),
    # PyTorch / Transformers must be imported and loaded before TensorFlow.
    ("sentiment_bert", "models.bert_model", "load_model"),
    ("identity_tfidf", "models.identity_model", "load_tfidf"),
    ("identity_bert", "models.identity_model", "load_bert"),
    # TensorFlow / Keras models load last.
    ("sentiment_lstm", "models.lstm_model", "load_model"),
    ("identity_lstm", "models.identity_model", "load_lstm"),
)


def warm_models() -> dict[str, dict]:
    """Load every available artifact; never raise, report per-model status."""
    results: dict[str, dict] = {}
    for name, module_name, function_name in _TARGETS:
        started = time.perf_counter()
        print(f"warmup {name}: loading", flush=True)
        try:
            module = importlib.import_module(module_name)
            getattr(module, function_name)()
            results[name] = {
                "ok": True,
                "seconds": round(time.perf_counter() - started, 2),
            }
        except Exception as error:  # noqa: BLE001 - keep the container usable
            results[name] = {
                "ok": False,
                "error": str(error),
                "seconds": round(time.perf_counter() - started, 2),
            }
        print(f"warmup {name}: {results[name]}", flush=True)
    return results
