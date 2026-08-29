# Attack-sim — synthetic events only

Python 3.10+, stdlib only. Default: JSONL on stdout. `--post` sends the dashboard ingest contract.

```bash
python ssh_bruteforce.py
python ssh_bruteforce.py --post --ingest-url http://127.0.0.1:3000/api/ingest --token change-me-before-going-live
python run_campaign.py --post --token "$INGEST_TOKEN"
```

These scripts do not brute-force SSH, dump LSASS, or disable Defender.
