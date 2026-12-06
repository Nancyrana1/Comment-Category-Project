# backend/scripts/train_all.py
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from models.tfidf_model import train as train_tfidf
from models.lstm_model import train as train_lstm
from models.bert_model import train as train_bert

print("\nTraining TF-IDF + Logistic Regression")
train_tfidf()

print("\nTraining LSTM")
train_lstm()

print("\nTraining BERT")
train_bert()