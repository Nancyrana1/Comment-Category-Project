import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")