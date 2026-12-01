"""
Server lokal untuk PyroAlert (dipakai oleh jalankan-server.sh / .bat).
- Menampung banyak permintaan sekaligus (halaman memuat ±30 file kecil).
- Tanpa cache: setiap kali file diubah, cukup refresh browser.
Cara pakai langsung:  python3 perintah/server.py   (port bisa diganti: python3 perintah/server.py 9000)
"""
import http.server, os, sys, webbrowser

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

class TanpaCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, fmt, *args):
        pass  # tidak menampilkan log tiap file agar terminal tetap bersih

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True

alamat = f"http://localhost:{PORT}"
print(f"🔥 PyroAlert berjalan di: {alamat}   (berhenti: Ctrl+C)")
if "--tanpa-browser" not in sys.argv:
    webbrowser.open(alamat)
try:
    Server(("127.0.0.1", PORT), TanpaCache).serve_forever()
except KeyboardInterrupt:
    print("\nServer dihentikan.")
