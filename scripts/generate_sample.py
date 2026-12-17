"""Generate a deterministic synthetic content-growth dataset.

The dataset is intentionally small and opinionated: 12 weeks of content
operations data with planted patterns that a cohort of analysis skills
(trend, driver, anomaly, structure, efficiency) can find.
"""

from __future__ import annotations

import csv
import json
from datetime import date, timedelta
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT_CSV = ROOT / "data" / "content-growth-weekly.csv"
OUT_META = ROOT / "data" / "sample-meta.json"

rng = np.random.default_rng(20261216)

WEEKS = [date(2026, 9, 21) + timedelta(weeks=i) for i in range(12)]
CONTENT_TYPES = ["图文", "视频", "直播", "问答"]
CHANNELS = ["推荐", "搜索", "关注", "活动"]
TOPICS = ["护肤", "家居", "数码", "户外"]

# Dimension weights for the impression mix.
CONTENT_W = {"图文": 0.34, "视频": 0.30, "直播": 0.20, "问答": 0.16}
CHANNEL_W = {"推荐": 0.40, "搜索": 0.22, "关注": 0.24, "活动": 0.14}
TOPIC_W = {"护肤": 0.32, "家居": 0.26, "数码": 0.24, "户外": 0.18}

# Base rates.
READ_RT = {"图文": 0.38, "视频": 0.32, "直播": 0.40, "问答": 0.36}
READ_CHANNEL = {"推荐": 1.00, "搜索": 0.95, "关注": 1.03, "活动": 1.05}
READ_TOPIC = {"护肤": 1.05, "家居": 0.98, "数码": 0.92, "户外": 1.00}

ENG_RT = {"图文": 0.055, "视频": 0.090, "直播": 0.110, "问答": 0.050}
ENG_CHANNEL = {"推荐": 1.00, "搜索": 0.95, "关注": 1.05, "活动": 0.95}

LEAD_RT = {"图文": 0.0110, "视频": 0.0140, "直播": 0.0170, "问答": 0.0120}
LEAD_CHANNEL = {"推荐": 1.00, "搜索": 1.22, "关注": 0.95, "活动": 0.80}
LEAD_TOPIC = {"护肤": 1.05, "家居": 1.00, "数码": 0.90, "户外": 0.95}

FOLLOWER_RT = {"图文": 0.0035, "视频": 0.0060, "直播": 0.0075, "问答": 0.0030}
CPM = {"推荐": 8.0, "搜索": 14.0, "关注": 6.0, "活动": 18.0}

# Recent four weeks (indices 8..11) vs prior four weeks (4..7).
RECENT_START = 8
RECENT = set(range(8, 12))

READ_RECENT_CONTENT = {"图文": 0.95, "视频": 0.85, "直播": 0.98, "问答": 0.94}
READ_RECENT_CHANNEL = {"推荐": 0.97, "搜索": 1.02, "关注": 0.98, "活动": 0.95}
LEAD_RECENT_CONTENT = {"图文": 0.96, "视频": 0.88, "直播": 0.97, "问答": 0.93}
LEAD_RECENT_CHANNEL = {"推荐": 0.97, "搜索": 1.16, "关注": 0.96, "活动": 0.95}
SPEND_RECENT = {"推荐": 1.03, "搜索": 1.04, "关注": 1.02, "活动": 1.08}

rows = []
for wi, week in enumerate(WEEKS):
    week_impr_factor = [1.00, 1.01, 0.99, 1.00, 1.01, 1.02, 1.00, 0.99, 1.02, 1.01, 1.00, 0.99][wi]
    for content in CONTENT_TYPES:
        for channel in CHANNELS:
            for topic in TOPICS:
                # Row impression share = product of weights (sums to 1).
                share = CONTENT_W[content] * CHANNEL_W[channel] * TOPIC_W[topic]
                impressions = 1_500_000 * week_impr_factor * share
                impressions *= float(rng.lognormal(0.0, 0.10))
                impressions = int(round(max(impressions, 3000)))

                read_rt = READ_RT[content] * READ_CHANNEL[channel] * READ_TOPIC[topic]
                eng_rt = ENG_RT[content] * ENG_CHANNEL[channel]
                lead_rt = LEAD_RT[content] * LEAD_CHANNEL[channel] * LEAD_TOPIC[topic]
                follower_rt = FOLLOWER_RT[content]

                if wi >= RECENT_START:
                    read_rt *= READ_RECENT_CONTENT[content] * READ_RECENT_CHANNEL[channel]
                    lead_rt *= LEAD_RECENT_CONTENT[content] * LEAD_RECENT_CHANNEL[channel]
                    cpm = CPM[channel] * SPEND_RECENT[channel]
                else:
                    cpm = CPM[channel]

                # A visible, deliberately planted anomaly:
                # 2026-11-23 (week index 9): video on the recommendation
                # channel loses roughly half of its expected reads.
                if wi == 9 and content == "视频" and channel == "推荐":
                    read_rt *= 0.55

                read_rt *= float(rng.lognormal(0.0, 0.045))
                eng_rt *= float(rng.lognormal(0.0, 0.05))
                lead_rt *= float(rng.lognormal(0.0, 0.05))

                reads = min(impressions, max(0, int(round(impressions * read_rt))))
                engagements = int(round(reads * eng_rt))
                followers = int(round(reads * follower_rt * float(rng.lognormal(0.0, 0.08))))
                leads = int(round(reads * lead_rt * float(rng.lognormal(0.0, 0.06))))
                spend = round(impressions * cpm / 1000 * float(rng.lognormal(0.0, 0.04)), 2)

                rows.append(
                    {
                        "日期": week.isoformat(),
                        "内容类型": content,
                        "渠道": channel,
                        "话题方向": topic,
                        "曝光量": impressions,
                        "阅读量": reads,
                        "互动量": engagements,
                        "新增关注": followers,
                        "引流咨询": leads,
                        "投放花费": spend,
                    }
                )

OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
with OUT_CSV.open("w", newline="", encoding="utf-8") as fh:
    writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    writer.writeheader()
    writer.writerows(rows)

# ---------------------------------------------------------------------------
# Quick summary used to tune the planted signals and to brief the design.
# ---------------------------------------------------------------------------
import pandas as pd

df = pd.DataFrame(rows)
df["日期"] = pd.to_datetime(df["日期"])
df["week"] = df["日期"].dt.strftime("%Y-%m-%d")
week_order = [d.isoformat() for d in WEEKS]
df["week_index"] = df["日期"].map({d: i for i, d in enumerate(WEEKS)})
df["period"] = np.where(df["week_index"] >= 8, "recent", np.where(df["week_index"] >= 4, "previous", "early"))


def agg(frame):
    return {
        "impressions": int(frame["曝光量"].sum()),
        "reads": int(frame["阅读量"].sum()),
        "engagements": int(frame["互动量"].sum()),
        "followers": int(frame["新增关注"].sum()),
        "leads": int(frame["引流咨询"].sum()),
        "spend": round(float(frame["投放花费"].sum()), 2),
    }


recent = agg(df[df["period"] == "recent"])
previous = agg(df[df["period"] == "previous"])
all_data = agg(df)
recent["read_rate"] = recent["reads"] / recent["impressions"]
recent["engagement_rate"] = recent["engagements"] / recent["reads"]
recent["cost_per_lead"] = recent["spend"] / recent["leads"]
previous["read_rate"] = previous["reads"] / previous["impressions"]
previous["engagement_rate"] = previous["engagements"] / previous["reads"]
previous["cost_per_lead"] = previous["spend"] / previous["leads"]

summary = {
    "rows": len(df),
    "weeks": len(WEEKS),
    "week_start": WEEKS[0].isoformat(),
    "week_end": WEEKS[-1].isoformat(),
    "all": all_data,
    "recent": recent,
    "previous": previous,
    "delta": {
        "impressions": recent["impressions"] / previous["impressions"] - 1,
        "reads": recent["reads"] / previous["reads"] - 1,
        "engagements": recent["engagements"] / previous["engagements"] - 1,
        "leads": recent["leads"] / previous["leads"] - 1,
        "spend": recent["spend"] / previous["spend"] - 1,
        "read_rate_pp": (recent["read_rate"] - previous["read_rate"]) * 100,
        "engagement_rate_pp": (recent["engagement_rate"] - previous["engagement_rate"]) * 100,
        "cost_per_lead": recent["cost_per_lead"] / previous["cost_per_lead"] - 1,
    },
}
OUT_META.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

print(json.dumps(summary, ensure_ascii=False, indent=2))

# Week-level reads and leads (for the trend chart).
print("\nweekly totals")
for wk in week_order:
    f = df[df["week"] == wk]
    print(wk, int(f["阅读量"].sum()), int(f["引流咨询"].sum()), round(f["投放花费"].sum(), 2))

# Driver by content type (recent vs previous).
print("\nleads by content type")
tbl = (
    df[df["period"].isin(["recent", "previous"])]
    .pivot_table(index="内容类型", columns="period", values="引流咨询", aggfunc="sum")
    .fillna(0)
)
tbl["change"] = tbl["recent"] - tbl["previous"]
print(tbl)

print("\nleads by channel")
tbl2 = (
    df[df["period"].isin(["recent", "previous"])]
    .pivot_table(index="渠道", columns="period", values="引流咨询", aggfunc="sum")
    .fillna(0)
)
tbl2["change"] = tbl2["recent"] - tbl2["previous"]
print(tbl2)

print("\nweekly reads by content type")
print(df.pivot_table(index="week", columns="内容类型", values="阅读量", aggfunc="sum"))

print("\nvideo x 推荐 weekly read rate")
seg = df[(df["内容类型"] == "视频") & (df["渠道"] == "推荐")]
print((seg.groupby("week")["阅读量"].sum() / seg.groupby("week")["曝光量"].sum()).round(4))
