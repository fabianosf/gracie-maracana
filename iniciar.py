"""Inicializador local para os dois serviços."""
import os
import shutil
import socket
import sqlite3
import subprocess
import sys
import time
from pathlib import Path

root = Path(__file__).resolve().parent
back, front = root / "backend", root / "frontend"
python = back / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
node, npm = shutil.which("node"), shutil.which("npm")
if not node or not npm:
    sys.exit("Instale Node.js 22.12+ com npm e reabra o terminal.")
version = subprocess.check_output([node, "-p", "process.versions.node"], text=True).strip()
if tuple(map(int, version.split(".")[:2])) < (22, 12):
    sys.exit(f"Node.js {version} detectado. Instale Node.js 22.12 ou mais recente.")
if not python.exists():
    subprocess.check_call([sys.executable, "-m", "venv", back / ".venv"])

def run(*args):
    subprocess.check_call([python, *args], cwd=back)

run("-m", "pip", "install", "-r", "requirements.txt")
vite = front / "node_modules/vite/bin/vite.js"
if not vite.exists() or vite.stat().st_mtime < (front / "package-lock.json").stat().st_mtime:
    subprocess.check_call([npm, "ci"], cwd=front)

old, db = root / "db.sqlite3", back / "db.sqlite3"
if old.is_file() and (not db.exists() or db.stat().st_size == 0):
    temp = back / "importacao.sqlite3"
    with sqlite3.connect(old) as source, sqlite3.connect(temp) as dest:
        source.backup(dest)
    source.close()
    dest.close()
    temp.replace(db)
    print("Cópia do banco anterior criada em backend.")
run("manage.py", "migrate")
check = "from django.contrib.auth import get_user_model; import sys; sys.exit(0 if get_user_model().objects.filter(is_superuser=True,is_active=True).exists() else 2)"
status = subprocess.call([python, "manage.py", "shell", "-c", check], cwd=back)
if status == 2:
    if not sys.stdin.isatty():
        sys.exit("Execute iniciar.py em um terminal interativo para criar o administrador.")
    run("manage.py", "createsuperuser")
    if input("Carregar alunos e aulas fictícios? [S/n] ").lower() != "n":
        run("manage.py", "demo")
elif status:
    sys.exit(status)

def ip_local():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return None

# --celular libera o acesso pela rede Wi-Fi (somente nesta execução, para testes).
celular = "--celular" in sys.argv
ip = ip_local() if celular else None
if celular and not ip:
    sys.exit("Não foi possível descobrir o IP da rede. Conecte-se ao Wi-Fi e tente de novo.")
env = {**os.environ, "GB_IP_REDE": ip} if ip else None
servers = []
try:
    servers.append(subprocess.Popen([python, "manage.py", "runserver", "127.0.0.1:8000", "--noreload"], cwd=back, env=env))
    servers.append(subprocess.Popen([node, vite, *(["--host", "0.0.0.0"] if ip else [])], cwd=front))
    if ip:
        print(f"No celular (mesmo Wi-Fi): http://{ip}:5173/", flush=True)
    print("Aplicativo em http://127.0.0.1:5173/  •  Ctrl+C para encerrar", flush=True)
    while all(p.poll() is None for p in servers):
        time.sleep(0.5)
    sys.exit("Um serviço parou. Confira as mensagens acima e as portas 8000 e 5173.")
except KeyboardInterrupt:
    pass
finally:
    for p in servers:
        if p.poll() is None:
            p.terminate()
        p.wait()
