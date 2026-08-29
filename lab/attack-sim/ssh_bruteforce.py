#!/usr/bin/env python3
"""Generate SSH failed-password events in /api/ingest JSON shape.

SIMULATION / TEST TRAFFIC GENERATOR
Does not open TCP/22, run hydra, or guess passwords against a live daemon.
Target fields are RFC1918 placeholders for the home lab inventory.
MITRE: T1110.001 (Password Guessing), T1021.004 (SSH).
"""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from schema import common_parser, emit, event  # noqa: E402


def build_events(count: int, host: str, attacker: str, dest: str) -> list[dict]:
    now = datetime.now(timezone.utc)
    users = ("root", "admin", "ubuntu", "oracle", "test")
    out = []
    for i in range(count):
        ts = now - timedelta(seconds=8 * (count - i))
        user = users[i % len(users)]
        port = 53110 + i
        out.append(
            event(
                timestamp=ts.strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
                source="authlog",
                host=host,
                event_id="sshd-failed",
                src_ip=attacker,
                dst_ip=dest,
                dst_port=22,
                src_user=user,
                message=(
                    f"sshd[{2000 + i}]: Failed password for {user} from {attacker} "
                    f"port {port} ssh2"
                ),
            )
        )
    return out


def main() -> None:
    parser = common_parser(__doc__)
    parser.add_argument("--count", type=int, default=8)
    parser.add_argument("--host", default="linux-web-01")
    parser.add_argument("--attacker", default="10.10.20.88")
    parser.add_argument("--dest", default="10.10.10.21")
    args = parser.parse_args()
    emit(build_events(args.count, args.host, args.attacker, args.dest), args)


if __name__ == "__main__":
    main()
