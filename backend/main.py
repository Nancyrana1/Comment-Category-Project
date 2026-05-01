from fastapi import FastAPI
from models.tfidf_model import predict_sentiment
from services.youtube import get_comments

from pydantic import BaseModel

app = FastAPI()

class RequestBody(BaseModel):
    url: str

@app.get("/")
def home():
    return {"message": "Backend is running"}

@app.post("/analyze")
def analyze(data: RequestBody):
    # TEMP dummy response (we'll connect ML next)
    return {
        "total_comments": 120,
        "positive_percentage": 72.5
    }