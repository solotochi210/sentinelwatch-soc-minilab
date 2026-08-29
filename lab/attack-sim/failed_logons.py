#!/usr/bin/env python3
"""Windows 4625 failed-logon events (password spray pattern).

SIMULATION ONLY — does not call LogonUser, net use, or hit a DC.
MITRE: T1110.003 (Password Spraying).
"""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from schema import common_parser, emit, event  # noqa: E402


USERS = ("Administrator", "backup", "jdoe", "svc_sql", "helpdesk", "guest")


def build_events(host: str, attacker: str) -> list[dict]:
    now = datetime.now(timezone.utc)
    out = []
    for i, user in enumerate(USERS):
        ts = now - timedelta(seconds=12 * (len(USERS) - i))
        out.append(
            event(
                timestamp=ts.strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
                source="windows-eventlog",
                host=host,
                event_id="4625",
                src_ip=attacker,
                dst_ip="10.10.10.10",
                src_user=user,
                message=(
                    f"An account failed to log on. EventID=4625 Account Name: {user} "
                    f"Source Network Address: {attacker} Logon Type: 3 "
                    f"Workstation Name: ATTACK-SIM"
                ),
            )
        )
    return out


def main() -> None:
    parser = common_parser(__doc__)
    parser.add_argument("--host", default="win-dc-01")
    parser.add_argument("--attacker", default="10.10.20.88")
    args = parser.parse_args()
    emit(build_events(args.host, args.attacker), args)


if __name__ == "__main__":
    main()
