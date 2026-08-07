"""
Revenue Intelligence Engine
Computes contribution margin, sales velocity, popularity score, profitability score,
and Boston Matrix classification for each menu item.
"""
import json, os, sys
import pandas as pd

def run(data_dir, output_dir):
    tx = pd.read_csv(os.path.join(data_dir, "transaction_data.csv"), parse_dates=["timestamp"])
    menu = pd.read_csv(os.path.join(data_dir, "menu_pricing.csv"))

    # --- Basic aggregations ---
    agg = tx.groupby(["item_id","item_name"]).agg(
        total_qty=("quantity","sum"),
        total_revenue=("price", lambda s: (s * tx.loc[s.index,"quantity"]).sum()),
        num_orders=("order_id","nunique"),
    ).reset_index()

    # Sales velocity: items sold per day
    days = (tx["timestamp"].max() - tx["timestamp"].min()).days or 1
    agg["sales_velocity"] = agg["total_qty"] / days

    # Merge with menu for cost
    agg = agg.merge(menu[["item_id","category","ingredient_cost","selling_price"]], on="item_id")

    # Contribution margin per unit and total
    agg["contribution_margin"] = agg["selling_price"] - agg["ingredient_cost"]
    agg["margin_pct"] = agg["contribution_margin"] / agg["selling_price"] * 100
    agg["total_profit"] = agg["contribution_margin"] * agg["total_qty"]

    # Load sentiment scores if available
    try:
        sent_path = os.path.join(output_dir, "sentiment_scores.json")
        with open(sent_path) as f:
            sent = {s["item_id"]: s["sentiment_score"] for s in json.load(f)}
        agg["sentiment_score"] = agg["item_id"].map(sent).fillna(0.5)
    except Exception:
        agg["sentiment_score"] = 0.5

    # Popularity score: normalised (freq * sentiment)
    max_qty = agg["total_qty"].max()
    agg["popularity_score"] = (agg["total_qty"] / max_qty * 0.7 +
                                agg["sentiment_score"] * 0.3).round(3)

    # Profitability score: normalised (margin * volume)
    max_profit = agg["total_profit"].max()
    agg["profitability_score"] = (agg["total_profit"] / max_profit).round(3)

    # Boston Matrix quadrants
    med_pop = agg["popularity_score"].median()
    med_prof = agg["profitability_score"].median()
    def classify(row):
        hi_pop = row["popularity_score"] >= med_pop
        hi_prof = row["profitability_score"] >= med_prof
        if hi_pop and hi_prof:   return "Star"
        if not hi_pop and hi_prof: return "Puzzle"
        if hi_pop and not hi_prof: return "Plow Horse"
        return "Dog"
    agg["classification"] = agg.apply(classify, axis=1)

    # Trend: daily revenue
    tx["date"] = tx["timestamp"].dt.date.astype(str)
    tx["line_revenue"] = tx["price"] * tx["quantity"]
    tx["line_profit"]  = (tx["price"] - tx["cost"]) * tx["quantity"]
    daily = tx.groupby("date").agg(revenue=("line_revenue","sum"), profit=("line_profit","sum")).reset_index()
    daily = daily.sort_values("date")

    # Summary KPIs
    kpis = {
        "total_revenue": round(tx["line_revenue"].sum(), 2),
        "total_profit": round(tx["line_profit"].sum(), 2),
        "avg_order_value": round(tx.groupby("order_id")["line_revenue"].sum().mean(), 2),
        "total_orders": int(tx["order_id"].nunique()),
        "overall_margin_pct": round(tx["line_profit"].sum() / tx["line_revenue"].sum() * 100, 2),
    }

    result = {
        "kpis": kpis,
        "items": agg.round(2).to_dict(orient="records"),
        "daily_trend": daily.to_dict(orient="records"),
    }

    out_path = os.path.join(output_dir, "menu_analytics.json")
    with open(out_path, "w") as f:
        json.dump(result, f, indent=2, default=str)
    print(f"  ✅ menu_analytics.json written ({len(agg)} items)")
    return result

if __name__ == "__main__":
    base = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base, "..", "..", "..", "datasets")
    out_dir  = os.path.join(base, "..", "..", "data")
    os.makedirs(out_dir, exist_ok=True)
    run(data_dir, out_dir)
