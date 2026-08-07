"""
Sentiment Analysis Engine
Uses TextBlob (or simple keyword scoring) to calculate per-item sentiment scores
from customer reviews.
"""
import json, os
import pandas as pd

def run(data_dir, output_dir):
    reviews = pd.read_csv(os.path.join(data_dir, "reviews.csv"))

    try:
        from textblob import TextBlob
        def get_sentiment(text):
            return (TextBlob(str(text)).sentiment.polarity + 1) / 2  # 0-1 scale
        reviews["polarity"] = reviews["review_text"].apply(get_sentiment)
        method = "TextBlob"
    except ImportError:
        # Fallback: use rating as a proxy (normalize to 0-1)
        reviews["polarity"] = reviews["rating"] / 5.0
        method = "rating-proxy"

    agg = reviews.groupby(["item_id","item_name"]).agg(
        sentiment_score=("polarity","mean"),
        avg_rating=("rating","mean"),
        review_count=("review_text","count"),
    ).reset_index()

    agg["sentiment_score"] = agg["sentiment_score"].round(3)
    agg["avg_rating"]      = agg["avg_rating"].round(2)

    # Sentiment label
    def label(s):
        if s >= 0.70: return "Positive"
        if s >= 0.50: return "Neutral"
        return "Negative"
    agg["sentiment_label"] = agg["sentiment_score"].apply(label)

    result = agg.to_dict(orient="records")
    out_path = os.path.join(output_dir, "sentiment_scores.json")
    with open(out_path, "w") as f:
        json.dump(result, f, indent=2)
    print(f"  ✅ sentiment_scores.json written ({len(result)} items, method={method})")
    return result

if __name__ == "__main__":
    base = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base, "..", "..", "..", "datasets")
    out_dir  = os.path.join(base, "..", "..", "data")
    os.makedirs(out_dir, exist_ok=True)
    run(data_dir, out_dir)
