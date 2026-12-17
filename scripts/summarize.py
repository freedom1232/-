import json
from pathlib import Path

import pandas as pd

p = Path(__file__).resolve().parents[1] / "data" / "content-growth-weekly.csv"
df = pd.read_csv(p)
df["日期"] = pd.to_datetime(df["日期"])
weeks = sorted(df["日期"].unique())
wi = {d: i for i, d in enumerate(weeks)}
df["wi"] = df["日期"].map(wi)
df["period"] = "early"
df.loc[df.wi.between(4, 7), "period"] = "previous"
df.loc[df.wi.between(8, 11), "period"] = "recent"
rec = df[df.period == "recent"]
prev = df[df.period == "previous"]

out = {}
out["search"] = {
    "recent_leads": int(rec[rec["渠道"] == "搜索"]["引流咨询"].sum()),
    "previous_leads": int(prev[prev["渠道"] == "搜索"]["引流咨询"].sum()),
    "recent_impressions_share": float(rec[rec["渠道"] == "搜索"]["曝光量"].sum() / rec["曝光量"].sum()),
    "recent_leads_share": float(rec[rec["渠道"] == "搜索"]["引流咨询"].sum() / rec["引流咨询"].sum()),
    "growth": float(rec[rec["渠道"] == "搜索"]["引流咨询"].sum() / prev[prev["渠道"] == "搜索"]["引流咨询"].sum() - 1),
}
out["video"] = {
    "recent_leads": int(rec[rec["内容类型"] == "视频"]["引流咨询"].sum()),
    "previous_leads": int(prev[prev["内容类型"] == "视频"]["引流咨询"].sum()),
    "recent_read_rate": float(rec[rec["内容类型"] == "视频"]["阅读量"].sum() / rec[rec["内容类型"] == "视频"]["曝光量"].sum()),
    "previous_read_rate": float(prev[prev["内容类型"] == "视频"]["阅读量"].sum() / prev[prev["内容类型"] == "视频"]["曝光量"].sum()),
}
out["totals"] = {
    "recent_leads": int(rec["引流咨询"].sum()),
    "previous_leads": int(prev["引流咨询"].sum()),
    "recent_reads": int(rec["阅读量"].sum()),
    "previous_reads": int(prev["阅读量"].sum()),
    "recent_impressions": int(rec["曝光量"].sum()),
    "previous_impressions": int(prev["曝光量"].sum()),
    "recent_engagements": int(rec["互动量"].sum()),
    "previous_engagements": int(prev["互动量"].sum()),
    "recent_spend": float(rec["投放花费"].sum()),
    "previous_spend": float(prev["投放花费"].sum()),
    "recent_read_rate": float(rec["阅读量"].sum() / rec["曝光量"].sum()),
    "previous_read_rate": float(prev["阅读量"].sum() / prev["曝光量"].sum()),
    "recent_cpl": float(rec["投放花费"].sum() / rec["引流咨询"].sum()),
    "previous_cpl": float(prev["投放花费"].sum() / prev["引流咨询"].sum()),
}
out["weekly_leads"] = [int(df[df["日期"] == d]["引流咨询"].sum()) for d in weeks]
out["weekly_impressions"] = [int(df[df["日期"] == d]["曝光量"].sum()) for d in weeks]
out["weekly_read_rate"] = [
    round(float(df[df["日期"] == d]["阅读量"].sum() / df[df["日期"] == d]["曝光量"].sum()), 6)
    for d in weeks
]
out["weekly_cpl"] = [
    round(float(df[df["日期"] == d]["投放花费"].sum() / df[df["日期"] == d]["引流咨询"].sum()), 4)
    for d in weeks
]
print(json.dumps(out, ensure_ascii=False, indent=2))
