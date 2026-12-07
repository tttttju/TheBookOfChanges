"""Score P09 observer-coded JSONL from stdin. Each row describes one independent first-time player."""
import json
import sys


def summarize(rows):
    seen = set()
    supported = set()
    before = after = 0
    abandoned = False
    for row in rows:
        player = row["player"]
        if not isinstance(player, str) or not player.strip() or player in seen:
            raise ValueError("每位玩家须有唯一编号")
        seen.add(player)
        keys = ("reviewed_before_seal", "unprompted_review_after_letter", "abandoned_during_cast_or_lookup")
        if any(type(row[key]) is not bool for key in keys):
            raise ValueError("观察字段必须为布尔值")
        suggestions = row["evidence_backed_advice"]
        if not isinstance(suggestions, list) or any(not isinstance(v, str) or not v.strip() for v in suggestions):
            raise ValueError("请列出观察员确认有事实依据的建议编号")
        supported.update(suggestions)
        before += row[keys[0]]
        after += row[keys[1]]
        abandoned |= row[keys[2]]
    n = len(seen)
    return dict(players=n, reviewed_before=before, reviewed_after=after, distinct_supported=len(supported),
                passed=5 <= n <= 8 and min(before, after) * 5 >= n * 3 and len(supported) >= 2 and not abandoned)


if __name__ == "__main__":
    print(json.dumps(summarize(json.loads(line) for line in sys.stdin if line.strip())))
