"""Ordini sintetici e deterministici: stesso seed, stessi byte."""
import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

START = datetime(2026, 1, 1, tzinfo=timezone.utc)
DAYS = 7
COUNTRIES = ["IT", "DE", "FR", "ES", "NL"]


def events(n: int, seed: int = 42):
    """Genera n eventi in streaming (memoria costante), in ordine di event_time."""
    rng = random.Random(seed)
    step = DAYS * 86400 / n
    for i in range(n):
        ts = START + timedelta(seconds=i * step)
        yield {
            "event_id": str(uuid.UUID(int=rng.getrandbits(128), version=4)),
            "order_id": i,
            "country": rng.choice(COUNTRIES),
            "amount": str(Decimal(rng.randint(500, 50000)) / 100),
            "event_time": ts.strftime("%Y-%m-%d %H:%M:%S"),
        }


def encode(event: dict) -> bytes:
    return json.dumps(event, separators=(",", ":")).encode()
