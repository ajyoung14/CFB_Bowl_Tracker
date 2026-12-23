#!/usr/bin/env python3
"""Local server that tells the browser to always re-check files, so updates show on reload."""
import http.server, socket, sys


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class DualStack(http.server.ThreadingHTTPServer):
    # Listen on IPv6 and IPv4, so "localhost" works whichever one the browser tries first.
    address_family = socket.AF_INET6

    def server_bind(self):
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except OSError:
            pass
        super().server_bind()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
try:
    srv = DualStack(("::", port), H)
except OSError as e:
    if e.errno == 48:
        sys.exit(f"Port {port} is already in use. Another copy of the server may be running or paused.\n"
                 f"Stop it with Ctrl+C in its terminal, or run:  kill $(lsof -t -iTCP:{port} -sTCP:LISTEN)")
    raise
print(f"Serving on http://localhost:{port}  (Ctrl+C to stop)")
srv.serve_forever()
