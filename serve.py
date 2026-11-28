import http.server
import os
import socketserver
import webbrowser
from functools import partial

PORT = int(os.environ.get("PORT", "8088"))
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def end_headers(self):
        # Prevent stale HTML/CSS/JS caching across updates while letting large .glb assets cache
        if not self.path.lower().endswith(".glb"):
            self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


class ThreadedServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    handler = partial(QuietHandler, directory=ROOT_DIR)
    with ThreadedServer(("127.0.0.1", PORT), handler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Serving Apex Dynamics Simulator at {url}")
        print("Press Ctrl+C to stop.")
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
