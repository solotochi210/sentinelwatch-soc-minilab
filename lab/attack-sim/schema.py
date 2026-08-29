"""Shared ingest-event helpers. Stdlib only.

Matches soc-dashboard/lib/types.ts IngestEvent. Ask before changing field names.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Any

SOURCES = (
    "sysmon",
    "wazuh",
    "suricata",
    "zeek",
    "windows-eventlog",
    "authlog",
    "simulator",
)

SIM_TAG = "sentinelwatch-sim"


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def event(**kwargs: Any) -> dict[str, Any]:
    payload = {k: v for k, v in kwargs.items() if v is not None}
    payload.setdefault("timestamp", utc_now())
    payload.setdefault("source", "simulator")
    payload.setdefault("fields", {})
    fields = dict(payload["fields"])
    fields.setdefault("simulation", True)
    fields.setdefault("marker", SIM_TAG)
    payload["fields"] = fields
    if SIM_TAG not in str(payload.get("message", "")):
        payload["message"] = f"{payload.get('message', '')} ({SIM_TAG})".strip()
    source = payload.get("source")
    if source not in SOURCES:
        raise ValueError(f"invalid source {source!r}")
    for required in ("host", "message"):
        if required not in payload:
            raise ValueError(f"missing {required}")
    return payload


def dump_jsonl(events: list[dict[str, Any]]) -> None:
    for item in events:
        sys.stdout.write(json.dumps(item, separators=(",", ":")) + "\n")


def post_events(url: str, token: str, events: list[dict[str, Any]]) -> dict[str, Any]:
    body = json.dumps({"events": events}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "content-type": "application/json",
            "x-ingest-token": token,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise SystemExit(f"ingest HTTP {exc.code}: {detail}") from exc


def common_parser(description: str) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=description,
        epilog="SIMULATION ONLY. Does not connect to SSH, dump credentials, or disable AV.",
    )
    parser.add_argument(
        "--post",
        action="store_true",
        help="POST to /api/ingest instead of printing JSONL",
    )
    parser.add_argument(
        "--ingest-url",
        default=os.environ.get("INGEST_URL", "http://127.0.0.1:3000/api/ingest"),
    )
    parser.add_argument(
        "--token",
        default=os.environ.get("INGEST_TOKEN", ""),
        help="x-ingest-token (or INGEST_TOKEN env)",
    )
    return parser


def emit(events: list[dict[str, Any]], args: argparse.Namespace) -> None:
    banner = (
        "=== SENTINELWATCH SIMULATION ===\n"
        "These records are synthetic. No packets were sent to a target host.\n"
    )
    sys.stderr.write(banner)
    if args.post:
        if not args.token:
            raise SystemExit("INGEST_TOKEN / --token is required with --post")
        result = post_events(args.ingest_url, args.token, events)
        sys.stderr.write(json.dumps(result, indent=2) + "\n")
    else:
        dump_jsonl(events)
