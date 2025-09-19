import pandas as pd
import json

CSV_FILE = "data.csv"
JSON_FILE = "data.json"

# อ่าน CSV
df_csv = pd.read_csv(CSV_FILE)
df_csv.columns = [c.strip().lower() for c in df_csv.columns]

# แตก CSV จากทีม → เป็นแถวละ 1 คน
rows = []
for _, row in df_csv.iterrows():
    school = row["school"]
    team = row["team_name"]
    for i in range(1, 4):
        fn_key = f"first_name_{i}_thai"
        ln_key = f"last_name_{i}_thai"
        if pd.notna(row.get(fn_key)) and pd.notna(row.get(ln_key)):
            rows.append({
                "first_name": str(row[fn_key]).strip(),
                "last_name": str(row[ln_key]).strip(),
                "school_name": str(school).strip(),
                "team_name": str(team).strip()
            })
df_csv_flat = pd.DataFrame(rows)

# อ่าน JSON
with open(JSON_FILE, "r", encoding="utf-8") as f:
    data = json.load(f)
df_json = pd.DataFrame(data["data"])
df_json = df_json[["first_name","last_name","school_name","team_name"]]

# ทำให้เป็น string และสร้าง key
def make_keys(df):
    return set(df.astype(str).apply(lambda r: "|".join(r), axis=1))

csv_keys = make_keys(df_csv_flat)
json_keys = make_keys(df_json)

only_in_csv = csv_keys - json_keys
only_in_json = json_keys - csv_keys

print(f"✅ จำนวน CSV (ทีม): {len(df_csv)} → แปลงเป็นคน {len(df_csv_flat)}")
print(f"✅ จำนวน JSON (คน): {len(df_json)}")
print(f"❌ ไม่ตรงกันใน CSV: {len(only_in_csv)}")
print(f"❌ ไม่ตรงกันใน JSON: {len(only_in_json)}")

if only_in_csv:
    print("\n--- Only in CSV ---")
    for row in list(only_in_csv)[:10]:
        print(row)

if only_in_json:
    print("\n--- Only in JSON ---")
    for row in list(only_in_json)[:10]:
        print(row)
