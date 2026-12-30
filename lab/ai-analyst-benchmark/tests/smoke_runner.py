"""Prova runner + SDK reale contro un finto server API locale. Richiede ClickHouse (build.py eseguito).

Il finto modello risponde sempre "abstain": i numeri prodotti non significano nulla e finiscono in una
cartella temporanea.
"""
import json
import os
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import anthropic  # noqa: E402

import report  # noqa: E402
import runner  # noqa: E402

seen = []


class Fake(BaseHTTPRequestHandler):
    def do_POST(self):
        req = json.loads(self.rfile.read(int(self.headers["content-length"])))
        seen.append(req)
        if "tools" in req and len(req["messages"]) == 1:
            content, stop = [{"type": "tool_use", "id": "toolu_1", "name": "run_query", "input": {"sql": "SELECT count() FROM bench.orders"}}], "tool_use"
        else:
            content, stop = [{"type": "text", "text": json.dumps({"action": "abstain", "sql": "", "message": "finto"})}], "end_turn"
        body = json.dumps({"id": "msg_1", "type": "message", "role": "assistant", "model": req["model"], "content": content,
                           "stop_reason": stop, "stop_sequence": None, "usage": {"input_tokens": 10, "output_tokens": 5}}).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), Fake)
threading.Thread(target=server.serve_forever, daemon=True).start()
client = anthropic.Anthropic(api_key="not-a-real-key", base_url=f"http://127.0.0.1:{server.server_port}",
                             http_client=anthropic.DefaultHttpxClient(trust_env=False))
with tempfile.TemporaryDirectory() as out:
    code = runner.main(["--model", "claude-haiku-5-5", "--max-usd", "1", "--limit", "20", "--out", out], client=client)
    report.main(out)
    with open(os.path.join(out, "summary.json")) as f:
        summary = json.load(f)["claude-haiku-5-5"]["condizioni"]
server.shutdown()
assert code == 0 and set(summary) == set(runner.CONDITIONS)
assert all(v["casi"] == 20 for v in summary.values())
assert any("tools" in r for r in seen) and all("fallbacks" not in r for r in seen)
# Il riferimento non deve mai raggiungere il modello.
assert not any("reference" in json.dumps(r) for r in seen)
print("SMOKE OK,", len(seen), "richieste")
