"""Sirve la app en tu ordenador. Uso:  py servidor.py   (opciones: --puerto 8000 --red --sin-abrir)"""
import argparse
import functools
import http.server
import pathlib
import socket
import webbrowser

CARPETA = pathlib.Path(__file__).resolve().parent


class Servidor(http.server.SimpleHTTPRequestHandler):
    # En Windows el registro puede dar tipos erróneos y el navegador rechaza los módulos.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, formato, *args):
        pass


def main():
    opciones = argparse.ArgumentParser(description=__doc__)
    opciones.add_argument("--puerto", type=int, default=8000)
    opciones.add_argument("--red", action="store_true", help="accesible desde otros equipos de tu wifi")
    opciones.add_argument("--sin-abrir", action="store_true", help="no abrir el navegador")
    args = opciones.parse_args()

    manejador = functools.partial(Servidor, directory=str(CARPETA))
    host = "0.0.0.0" if args.red else "127.0.0.1"
    try:
        servidor = http.server.ThreadingHTTPServer((host, args.puerto), manejador)
    except OSError:
        raise SystemExit(f"El puerto {args.puerto} está ocupado. Prueba: py servidor.py --puerto 8001")

    url = f"http://localhost:{args.puerto}/?demo"
    print(f"Demo:    {url}")
    print(f"Pruebas: http://localhost:{args.puerto}/tests/")
    if args.red:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            try:
                s.connect(("10.255.255.255", 1))
                print(f"Móvil (misma wifi): http://{s.getsockname()[0]}:{args.puerto}/?demo")
            except OSError:
                pass
    print("Ctrl+C para parar.")
    if not args.sin_abrir:
        webbrowser.open(url)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nParado.")


if __name__ == "__main__":
    main()
