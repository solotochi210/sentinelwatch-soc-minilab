#!/usr/bin/env python3
"""Sysmon-shaped PowerShell EncodedCommand event.

The encoded blob is UTF-16LE Base64 of: Write-Output 'sentinelwatch-sim'
That is a benign print, not malware. MITRE: T1059.001, T1027.
"""

from __future__ import annotations

import base64
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from schema import common_parser, emit, event  # noqa: E402

BENIGN = "Write-Output 'sentinelwatch-sim'"
ENCODED = base64.b64encode(BENIGN.encode("utf-16le")).decode("ascii")


def build_events(host: str) -> list[dict]:
    cmd = f"powershell.exe -NoP -NonI -Enc {ENCODED}"
    return [
        event(
            source="sysmon",
            host=host,
            event_id="1",
            process="powershell.exe",
            command_line=cmd,
            message=(
                "Sysmon Event 1 ProcessCreate "
                r"Image=C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe "
                f"CommandLine={cmd}"
            ),
        )
    ]


def main() -> None:
    parser = common_parser(__doc__)
    parser.add_argument("--host", default="win-ws-04")
    args = parser.parse_args()
    emit(build_events(args.host), args)


if __name__ == "__main__":
    main()
