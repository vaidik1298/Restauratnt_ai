"""
Master ML Pipeline Orchestrator
Run this once to generate all JSON data files consumed by the backend.
"""
import os, sys

BASE   = os.path.dirname(os.path.abspath(__file__))
DATA   = os.path.join(BASE, "..", "..", "..", "datasets")
OUTPUT = os.path.join(BASE, "..", "..", "data")
os.makedirs(OUTPUT, exist_ok=True)

sys.path.insert(0, BASE)

def main():
    print("=" * 55)
    print("  Restaurant AI — ML Pipeline")
    print("=" * 55)

    # 1. Sentiment (needed by revenue engine for popularity score)
    print("\n[1/4] Running Sentiment Analysis...")
    import sentiment_engine
    sentiment_engine.run(DATA, OUTPUT)

    # 2. Revenue Intelligence
    print("\n[2/4] Running Revenue Intelligence Engine...")
    import revenue_engine
    revenue_engine.run(DATA, OUTPUT)

    # 3. Combo Recommendations
    print("\n[3/4] Running Combo Recommendation Engine...")
    import combo_engine
    combo_engine.run(DATA, OUTPUT)

    # 4. Price Optimization
    print("\n[4/4] Running Price Optimization Engine...")
    import price_optimizer
    price_optimizer.run(DATA, OUTPUT)

    print("\n" + "=" * 55)
    print("  ✨ Pipeline complete! All JSON files written to:")
    print(f"  {OUTPUT}")
    print("=" * 55)

if __name__ == "__main__":
    main()
