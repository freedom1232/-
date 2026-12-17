"""Build the sample analysis payload used by the design draft.

This is deliberately separate from the future browser-side analysis engine.
It gives the design realistic numbers that are traceable to data/sample.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "data" / "content-growth-weekly.csv"
OUT = ROOT / "data" / "sample-analysis.json"

df = pd.read_csv(CSV)
df["日期"] = pd.to_datetime(df["日期"])
df["week_index"] = df["日期"].rank(method="dense").astype(int) - 1
week_order = sorted(df["日期"].unique())
df["period"] = "early"
df.loc[df["week_index"].isin([4, 5, 6, 7]), "period"] = "previous"
df.loc[df["week_index"].isin([8, 9, 10, 11]), "period"] = "recent"

recent = df[df["period"] == "recent"]
previous = df[df["period"] == "previous"]


def totals(frame: pd.DataFrame) -> dict:
    impressions = int(frame["曝光量"].sum())
    reads = int(frame["阅读量"].sum())
    engagements = int(frame["互动量"].sum())
    followers = int(frame["新增关注"].sum())
    leads = int(frame["引流咨询"].sum())
    spend = float(frame["投放花费"].sum())
    return {
        "impressions": impressions,
        "reads": reads,
        "engagements": engagements,
        "followers": followers,
        "leads": leads,
        "spend": round(spend, 2),
        "read_rate": reads / impressions,
        "engagement_rate": engagements / reads,
        "cost_per_lead": spend / leads,
        "followers_per_1k_reads": followers / reads * 1000,
    }


r = totals(recent)
p = totals(previous)

weekly = []
for d in week_order:
    frame = df[df["日期"] == d]
    t = totals(frame)
    weekly.append(
        {
            "date": pd.Timestamp(d).strftime("%Y-%m-%d"),
            "impressions": t["impressions"],
            "reads": t["reads"],
            "engagements": t["engagements"],
            "leads": t["leads"],
            "spend": round(t["spend"], 2),
            "read_rate": round(t["read_rate"], 6),
        }
    )

by_content = (
    df[df["period"].isin(["recent", "previous"])]
    .pivot_table(index="内容类型", columns="period", values="引流咨询", aggfunc="sum")
    .reindex(columns=["previous", "recent"])
)
by_channel = (
    df[df["period"].isin(["recent", "previous"])]
    .pivot_table(index="渠道", columns="period", values="引流咨询", aggfunc="sum")
    .reindex(columns=["previous", "recent"])
)
by_topic = (
    df[df["period"].isin(["recent", "previous"])]
    .pivot_table(index="话题方向", columns="period", values="引流咨询", aggfunc="sum")
    .reindex(columns=["previous", "recent"])
)

total_change = r["leads"] - p["leads"]


def change_rows(table: pd.DataFrame) -> list[dict]:
    rows = []
    for idx, row in table.iterrows():
        prev = int(row["previous"])
        rec = int(row["recent"])
        change = rec - prev
        rows.append(
            {
                "label": str(idx),
                "previous": prev,
                "recent": rec,
                "change": change,
                "share_of_change": round(change / total_change, 4),
            }
        )
    return sorted(rows, key=lambda row: row["change"])


content_rows = change_rows(by_content)
channel_rows = change_rows(by_channel)
topic_rows = change_rows(by_topic)

seg = df[(df["内容类型"] == "视频") & (df["渠道"] == "推荐")]
seg_weekly = []
for d in week_order:
    frame = seg[seg["日期"] == d]
    seg_weekly.append(
        {
            "date": pd.Timestamp(d).strftime("%Y-%m-%d"),
            "read_rate": round(float(frame["阅读量"].sum() / frame["曝光量"].sum()), 6),
            "reads": int(frame["阅读量"].sum()),
            "impressions": int(frame["曝光量"].sum()),
        }
    )

anomaly_rates = [x["read_rate"] for x in seg_weekly]
anomaly_idx = max(range(len(anomaly_rates)), key=lambda i: abs(anomaly_rates[i] - sorted(anomaly_rates)[len(anomaly_rates) // 2]))
median = sorted(anomaly_rates)[len(anomaly_rates) // 2]
anomaly = {
    "date": seg_weekly[anomaly_idx]["date"],
    "rate": seg_weekly[anomaly_idx]["read_rate"],
    "median": median,
    "gap_pp": (anomaly_rates[anomaly_idx] - median) * 100,
}

payload = {
    "meta": {
        "rows": int(len(df)),
        "weeks": len(week_order),
        "range": f"{pd.Timestamp(week_order[0]).strftime('%Y.%m.%d')} — {(pd.Timestamp(week_order[-1]) + pd.Timedelta(days=6)).strftime('%Y.%m.%d')}",
        "content_types": sorted(df["内容类型"].unique().tolist()),
        "channels": sorted(df["渠道"].unique().tolist()),
        "topics": sorted(df["话题方向"].unique().tolist()),
    },
    "periods": {
        "recent": {**r, "impressions": r["impressions"], "spend": r["spend"]},
        "previous": {**p, "impressions": p["impressions"], "spend": p["spend"]},
    },
    "delta": {
        "impressions": r["impressions"] / p["impressions"] - 1,
        "reads": r["reads"] / p["reads"] - 1,
        "engagements": r["engagements"] / p["engagements"] - 1,
        "leads": r["leads"] / p["leads"] - 1,
        "spend": r["spend"] / p["spend"] - 1,
        "read_rate_pp": (r["read_rate"] - p["read_rate"]) * 100,
        "engagement_rate_pp": (r["engagement_rate"] - p["engagement_rate"]) * 100,
        "cost_per_lead": r["cost_per_lead"] / p["cost_per_lead"] - 1,
        "followers": r["followers"] / p["followers"] - 1,
    },
    "weekly": weekly,
    "by_content": content_rows,
    "by_channel": channel_rows,
    "by_topic": topic_rows,
    "anomaly": {
        **anomaly,
        "weekly": seg_weekly,
        "series_label": "视频 × 推荐",
    },
    "notes": {
        "derived_metrics": [
            {"name": "阅读率", "formula": "阅读量 ÷ 曝光量"},
            {"name": "互动率", "formula": "互动量 ÷ 阅读量"},
            {"name": "单次咨询成本", "formula": "投放花费 ÷ 引流咨询"},
        ],
        "latest_week": pd.Timestamp(week_order[-1]).strftime("%Y-%m-%d"),
    },
}

OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(payload["delta"], ensure_ascii=False, indent=2))
print(json.dumps(payload["by_content"], ensure_ascii=False, indent=2))
print(json.dumps(payload["by_channel"], ensure_ascii=False, indent=2))
print(json.dumps(payload["anomaly"], ensure_ascii=False, indent=2))
