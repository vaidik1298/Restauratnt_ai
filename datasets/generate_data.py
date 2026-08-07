import csv
import random
import uuid
from datetime import datetime, timedelta

random.seed(42)

# ─── Menu items ─────────────────────────────────────────────────────────────
MENU_ITEMS = [
    # id, name, category, ingredient_cost, selling_price
    (1,  "Margherita Pizza",    "Pizza",     120, 280),
    (2,  "Paneer Pizza",        "Pizza",     150, 320),
    (3,  "Chicken Pizza",       "Pizza",     180, 380),
    (4,  "BBQ Pizza",           "Pizza",     170, 360),
    (5,  "Veg Burger",          "Burger",     60, 149),
    (6,  "Chicken Burger",      "Burger",     90, 199),
    (7,  "Double Patty Burger", "Burger",    120, 249),
    (8,  "Classic Fries",       "Sides",      25,  79),
    (9,  "Peri Peri Fries",     "Sides",      30,  99),
    (10, "Onion Rings",         "Sides",      20,  69),
    (11, "Coke",                "Beverage",   15,  60),
    (12, "Pepsi",               "Beverage",   15,  60),
    (13, "Mango Lassi",         "Beverage",   30,  89),
    (14, "Cold Coffee",         "Beverage",   40, 110),
    (15, "Fresh Lime Soda",     "Beverage",   20,  69),
    (16, "Chocolate Lava Cake", "Dessert",    55, 149),
    (17, "Gulab Jamun",         "Dessert",    25,  79),
    (18, "Ice Cream Sundae",    "Dessert",    45, 119),
    (19, "Paneer Tikka",        "Starter",    90, 229),
    (20, "Chicken Wings",       "Starter",   110, 269),
    (21, "Veg Spring Rolls",    "Starter",    50, 129),
    (22, "Garlic Bread",        "Sides",      30,  89),
    (23, "Cheese Garlic Bread", "Sides",      40, 109),
    (24, "Pasta Arrabiata",     "Pasta",     100, 239),
    (25, "White Sauce Pasta",   "Pasta",     110, 259),
    (26, "Dal Tadka",           "Indian",     50, 159),
    (27, "Paneer Butter Masala","Indian",    100, 259),
    (28, "Butter Naan",         "Indian",     20,  49),
    (29, "Jeera Rice",          "Indian",     40, 129),
    (30, "Veg Thali",           "Indian",    120, 299),
]

# Popularity weights (higher = more likely to be ordered)
POPULARITY = [10,12,8,7,15,18,10,20,14,8,25,20,12,10,8,9,15,10,16,12,10,18,14,8,7,12,10,20,14,6]

def write_menu_pricing():
    with open("menu_pricing.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["item_id","item_name","category","ingredient_cost","selling_price"])
        for item in MENU_ITEMS:
            w.writerow(item)
    print("✅ menu_pricing.csv written")

def write_transactions():
    rows = []
    base_date = datetime(2024, 1, 1)
    customer_ids = [str(uuid.uuid4())[:8] for _ in range(300)]

    for _ in range(6000):
        order_id = str(uuid.uuid4())[:8]
        customer_id = random.choice(customer_ids)
        ts = base_date + timedelta(
            days=random.randint(0, 364),
            hours=random.randint(10, 22),
            minutes=random.randint(0, 59)
        )
        # Each order has 1–4 line items
        num_items = random.randint(1, 4)
        chosen = random.choices(range(len(MENU_ITEMS)), weights=POPULARITY, k=num_items)
        chosen = list(set(chosen))  # deduplicate within order
        for idx in chosen:
            item = MENU_ITEMS[idx]
            qty = random.choices([1, 2, 3], weights=[60, 30, 10])[0]
            rows.append([
                order_id, item[0], item[1], qty,
                item[4], item[3],
                ts.strftime("%Y-%m-%d %H:%M:%S"), customer_id
            ])

    with open("transaction_data.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["order_id","item_id","item_name","quantity","price","cost","timestamp","customer_id"])
        for r in rows:
            w.writerow(r)
    print(f"✅ transaction_data.csv written ({len(rows)} rows)")

def write_reviews():
    positive = [
        "Absolutely loved it!", "Delicious and fresh.", "Will order again!",
        "Best in town!", "Great value for money.", "Perfectly cooked.",
        "My favourite item on the menu.", "Highly recommended!",
        "Superb taste and quality.", "Amazing flavour profile."
    ]
    negative = [
        "Not worth the price.", "Very bland taste.", "Disappointed with quality.",
        "Would not order again.", "Too spicy for me.", "Took forever to arrive.",
        "Mediocre at best.", "Portion size too small.", "Cold when delivered.",
        "Needs improvement."
    ]
    neutral = [
        "It was okay.", "Decent but not great.", "Average experience.",
        "Nothing special but fine.", "Acceptable quality."
    ]

    rows = []
    base_date = datetime(2024, 1, 1)
    for item in MENU_ITEMS:
        for _ in range(random.randint(25, 50)):
            rating = random.choices([1,2,3,4,5], weights=[5,8,12,35,40])[0]
            if rating >= 4:
                text = random.choice(positive)
            elif rating == 3:
                text = random.choice(neutral)
            else:
                text = random.choice(negative)
            review_date = base_date + timedelta(days=random.randint(0, 364))
            rows.append([item[0], item[1], rating, text, review_date.strftime("%Y-%m-%d")])

    with open("reviews.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["item_id","item_name","rating","review_text","review_date"])
        for r in rows:
            w.writerow(r)
    print(f"✅ reviews.csv written ({len(rows)} rows)")

if __name__ == "__main__":
    import os
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    write_menu_pricing()
    write_transactions()
    write_reviews()
    print("\n🎉 All datasets generated successfully!")
