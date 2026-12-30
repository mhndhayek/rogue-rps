#!/usr/bin/env python3
"""Local dev server with no-cache headers: python3 server.py [port] [directory]."""
import functools
import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # browsers ask for well over 100 files at once


port = int(sys.argv[1]) if len(sys.argv) > 1 else 3456
root = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public')
handler = functools.partial(NoCacheHandler, directory=root)
print(f'Serving {root} on http://localhost:{port}')
Server(('127.0.0.1', port), handler).serve_forever()
