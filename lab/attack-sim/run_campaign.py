#!/usr/bin/env python3
"""Run the full simulated campaign and optionally POST to /api/ingest.

Same JSON shape as the dashboard demo, generated independently of lib/demo.ts
so the lab path stays clearly separated.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from c2_beacon import build_events as beacons  # noqa: E402
from failed_logons import build_events as spray  # noqa: E402
from powershell_abuse import build_events as powershell  # noqa: E402
from schema import common_parser, emit, event  # noqa: E402
from ssh_bruteforce import build_events as ssh  # noqa: E402


def campaign() -> list[dict]:
    events: list[dict] = []
    events.append(
        event(
            source="suricata",
            host="sensor-01",
            event_id="1000002",
            src_ip="10.10.20.88",
            dst_ip="10.10.10.0",
            message=(
                "SURICATA SYN scan / service discovery scan from 10.10.20.88 "
                "toward 10.10.10.0/24 ports 22,80,443,445,3389"
            ),
        )
    )
    events.extend(ssh(8, "linux-web-01", "10.10.20.88", "10.10.10.21"))
    events.append(
        event(
            source="authlog",
            host="linux-web-01",
            event_id="sshd-accepted",
            src_ip="10.10.20.88",
            dst_ip="10.10.10.21",
            dst_port=22,
            src_user="admin",
            message="sshd[2108]: Accepted password for admin from 10.10.20.88 port 53201 ssh2",
        )
    )
    events.extend(spray("win-dc-01", "10.10.20.88"))
    events.extend(powershell("win-ws-04"))
    events.append(
        event(
            source="sysmon",
            host="win-ws-04",
            event_id="10",
            process="proc-sim.exe",
            message=(
                r"Sysmon EID 10 ProcessAccess TargetImage=C:\Windows\System32\lsass.exe "
                r"GrantedAccess=0x1010 Image=C:\Users\jdoe\AppData\Local\Temp\proc-sim.exe "
                "(simulation — no credential dump performed)"
            ),
        )
    )
    events.extend(beacons("win-ws-04", "10.10.99.50", 443, 3))
    return events


def main() -> None:
    parser = common_parser(__doc__)
    args = parser.parse_args()
    emit(campaign(), args)


if __name__ == "__main__":
    main()
