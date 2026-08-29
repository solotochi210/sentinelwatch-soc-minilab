#!/usr/bin/env python3
"""Tail Wazuh alerts.json and POST matching records to SentinelWatch ingest.

Maps Wazuh archive JSON (one object per line) onto the dashboard IngestEvent
shape. Does not change /api/ingest. Requires outbound HTTPS only.

Wazuh alert JSON fields used (current 4.x archives):
  timestamp, agent.name, rule.id, rule.description, full_log,
  data.srcip, data.srcuser, decoder.name

If a field is missing we skip it rather than inventing values.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "attack-sim"))

from schema import post_events  # noqa: E402


def map_alert(raw: dict[str, Any]) -> dict[str, Any] | None:
    full_log = raw.get("full_log") or raw.get("rule", {}).get("description")
    if not isinstance(full_log, str) or not full_log:
        return None
    agent = raw.get("agent") if isinstance(raw.get("agent"), dict) else {}
    host = agent.get("name") or raw.get("manager", {}).get("name") or "wazuh-unknown"
    data = raw.get("data") if isinstance(raw.get("data"), dict) else {}
    rule = raw.get("rule") if isinstance(raw.get("rule"), dict) else {}
    ts = raw.get("timestamp")
    if not isinstance(ts, str):
        return None
    # Wazuh uses 2024-01-01T00:00:00.000+0000 — normalize a trailing +0000
    if ts.endswith("+0000"):
        ts = ts[:-5] + "Z"
    source = "wazuh"
    decoder = raw.get("decoder", {})
    decoder_name = decoder.get("name") if isinstance(decoder, dict) else None
    if decoder_name == "sshd":
        source = "authlog"
    elif decoder_name == "windows_eventchannel":
        source = "windows-eventlog"

    event: dict[str, Any] = {
        "timestamp": ts,
        "source": source,
        "host": str(host),
        "message": full_log,
        "event_id": str(rule.get("id")) if rule.get("id") is not None else None,
        "src_ip": data.get("srcip") or data.get("src_ip"),
        "src_user": data.get("srcuser") or data.get("dstuser"),
        "fields": {
            "wazuh_rule_id": rule.get("id"),
            "wazuh_rule": rule.get("description"),
            "forwarded": True,
        },
    }
    return {k: v for k, v in event.items() if v is not None}


def follow(path: Path, start_at_end: bool) -> Any:
    with path.open("r", encoding="utf-8", errors="replace") as handle:
        if start_at_end:
            handle.seek(0, os.SEEK_END)
        while True:
            line = handle.readline()
            if not line:
                time.sleep(0.5)
                continue
            yield line


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Path to alerts.json")
    parser.add_argument("--follow", action="store_true")
    parser.add_argument(
        "--ingest-url",
        default=os.environ.get("INGEST_URL", "http://127.0.0.1:3000/api/ingest"),
    )
    parser.add_argument("--token", default=os.environ.get("INGEST_TOKEN", ""))
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if not args.dry_run and not args.token:
        raise SystemExit("INGEST_TOKEN / --token required unless --dry-run")
    if not args.path.exists():
        raise SystemExit(f"missing {args.path}")

    iterator = follow(args.path, start_at_end=True) if args.follow else args.path.open(
        encoding="utf-8", errors="replace"
    )
    batch: list[dict[str, Any]] = []
    try:
        for line in iterator:
            line = line.strip()
            if not line:
                continue
            try:
                raw = json.loads(line)
            except json.JSONDecodeError:
                continue
            if not isinstance(raw, dict):
                continue
            mapped = map_alert(raw)
            if not mapped:
                continue
            if args.dry_run:
                sys.stdout.write(json.dumps(mapped) + "\n")
                continue
            batch.append(mapped)
            if len(batch) >= 20:
                print(post_events(args.ingest_url, args.token, batch), file=sys.stderr)
                batch.clear()
        if batch and not args.dry_run:
            print(post_events(args.ingest_url, args.token, batch), file=sys.stderr)
    finally:
        if hasattr(iterator, "close"):
            iterator.close()


if __name__ == "__main__":
    main()
