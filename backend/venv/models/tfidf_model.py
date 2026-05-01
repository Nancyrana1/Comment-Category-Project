from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

# dummy training data (replace later with real dataset)
texts = ["good video", "bad content", "awesome", "worst video"]
labels = [1, 0, 1, 0]

vectorizer = TfidfVectorizer()
X = vectorizer.fit_transform(texts)

model = LogisticRegression()
model.fit(X, labels)

def predict_sentiment(comments):
    X_input = vectorizer.transform(comments)
    preds = model.predict(X_input)
    return preds.tolist()