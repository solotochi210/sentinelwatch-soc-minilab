#!/usr/bin/env python3
"""Periodic HTTP beacon events (Zeek/Suricata shaped).

SIMULATION ONLY — does not phone home. Destination is RFC1918 placeholder 10.10.99.50.
MITRE: T1071.001 (Web Protocols), optional T1571 if --port 4444.
"""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from schema import common_parser, emit, event  # noqa: E402


def build_events(host: str, c2: str, port: int, count: int) -> list[dict]:
    now = datetime.now(timezone.utc)
    out = []
    for i in range(count):
        ts = now - timedelta(seconds=60 * (count - i))
        out.append(
            event(
                timestamp=ts.strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
                source="zeek",
                host=host,
                event_id="http",
                src_ip="10.10.10.44",
                dst_ip=c2,
                dst_port=port,
                message=(
                    f"zeek_http periodic http beacon src=10.10.10.44 dst={c2} "
                    f"uri=/cdn/update checkin_interval_s=60"
                ),
            )
        )
    return out


def main() -> None:
    parser = common_parser(__doc__)
    parser.add_argument("--host", default="win-ws-04")
    parser.add_argument("--c2", default="10.10.99.50")
    parser.add_argument("--port", type=int, default=443)
    parser.add_argument("--count", type=int, default=4)
    args = parser.parse_args()
    emit(build_events(args.host, args.c2, args.port, args.count), args)


if __name__ == "__main__":
    main()
