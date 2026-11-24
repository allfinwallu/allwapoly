from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js':'text/javascript', '.mjs':'text/javascript', '.m2a':'audio/mpeg', '.glb':'model/gltf-binary', '.wasm':'application/wasm'}
print('Buka http://localhost:8000/index.html di browser. Tekan Ctrl+C untuk berhenti.')
try:
    ThreadingHTTPServer(('127.0.0.1',8000), Handler).serve_forever()
except KeyboardInterrupt:
    print('Server dihentikan.')
