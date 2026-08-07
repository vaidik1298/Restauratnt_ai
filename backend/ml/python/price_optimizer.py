"""
Price Optimization Engine
Analyzes demand patterns vs price to suggest optimal price adjustments.
Uses simple elasticity estimation and margin targets.
"""
import json, os
import pandas as pd
import numpy as np

def run(data_dir, output_dir):
    tx   = pd.read_csv(os.path.join(data_dir, "transaction_data.csv"), parse_dates=["timestamp"])
    menu = pd.read_csv(os.path.join(data_dir, "menu_pricing.csv"))

    tx["line_revenue"] = tx["price"] * tx["quantity"]
    agg = tx.groupby(["item_id","item_name"]).agg(
        total_qty=("quantity","sum"),
        num_orders=("order_id","nunique"),
    ).reset_index()
    agg = agg.merge(menu[["item_id","category","ingredient_cost","selling_price"]], on="item_id")

    days = (tx["timestamp"].max() - tx["timestamp"].min()).days or 1
    agg["daily_velocity"] = agg["total_qty"] / days

    # Normalise velocity and margin
    agg["margin"] = agg["selling_price"] - agg["ingredient_cost"]
    agg["margin_pct"] = agg["margin"] / agg["selling_price"]

    v_med = agg["daily_velocity"].median()
    m_med = agg["margin_pct"].median()

    suggestions = []
    for _, row in agg.iterrows():
        cur_price = row["selling_price"]
        margin_pct = row["margin_pct"]
        velocity   = row["daily_velocity"]

        # Strategy selection
        if velocity > v_med and margin_pct < m_med:
            # High demand, low margin → increase price slightly
            suggested = round(cur_price * 1.10, -1)  # round to nearest 10
            action    = "increase"
            rationale = "High demand, below-average margin — safe to raise price 10%"
            impact    = round((suggested - row["ingredient_cost"]) * velocity * days
                              - (cur_price - row["ingredient_cost"]) * velocity * days, 2)
        elif velocity < v_med and margin_pct > m_med:
            # Low demand, high margin → lower price to boost volume
            suggested = round(cur_price * 0.90, -1)
            action    = "decrease"
            rationale = "Low demand despite high margin — price reduction may boost volume"
            impact    = round((suggested - row["ingredient_cost"]) * velocity * 1.25 * days
                              - (cur_price - row["ingredient_cost"]) * velocity * days, 2)
        elif velocity < v_med and margin_pct < m_med:
            # Both low → significant reduction or bundle
            suggested = round(cur_price * 0.88, -1)
            action    = "bundle"
            rationale = "Underperformer — recommend bundling or promotional pricing"
            impact    = 0.0
        else:
            # Star item → maintain or minor increase
            suggested = round(cur_price * 1.05, -1)
            action    = "maintain"
            rationale = "Strong performer — slight price increase unlikely to impact demand"
            impact    = round((suggested - row["ingredient_cost"]) * velocity * days
                              - (cur_price - row["ingredient_cost"]) * velocity * days, 2)

        # Ensure minimum margin is preserved
        min_price = round(row["ingredient_cost"] * 1.3)
        suggested = max(suggested, min_price)

        suggestions.append({
            "item_id":            int(row["item_id"]),
            "item_name":          row["item_name"],
            "category":           row["category"],
            "current_price":      int(cur_price),
            "suggested_price":    int(suggested),
            "price_delta":        int(suggested - cur_price),
            "price_delta_pct":    round((suggested - cur_price) / cur_price * 100, 1),
            "action":             action,
            "rationale":          rationale,
            "ingredient_cost":    int(row["ingredient_cost"]),
            "current_margin_pct": round(margin_pct * 100, 1),
            "new_margin_pct":     round((suggested - row["ingredient_cost"]) / suggested * 100, 1),
            "est_profit_impact":  round(impact, 2),
            "daily_velocity":     round(velocity, 2),
        })

    out_path = os.path.join(output_dir, "price_suggestions.json")
    with open(out_path, "w") as f:
        json.dump(suggestions, f, indent=2)
    print(f"  ✅ price_suggestions.json written ({len(suggestions)} items)")
    return suggestions

if __name__ == "__main__":
    base = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base, "..", "..", "..", "datasets")
    out_dir  = os.path.join(base, "..", "..", "data")
    os.makedirs(out_dir, exist_ok=True)
    run(data_dir, out_dir)
