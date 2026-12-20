@python -x "%~f0" %* & exit /b
import sys, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

folder = Path(__file__).resolve().parent
types = {"/road-graph.html": "text/html", "/road-graph.json": "application/json"}

class MapFiles(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.partition("?")[0]
        if path == "/":
            path = "/road-graph.html"
        if path not in types:
            return self.send_error(404)
        try:
            data = (folder / path[1:]).read_bytes()
        except OSError:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", types[path] + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

with ThreadingHTTPServer(("127.0.0.1", 0), MapFiles) as server:
    url = "http://127.0.0.1:%d/road-graph.html" % server.server_port
    print(url, flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    print("Close this window or press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass