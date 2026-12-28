#!/usr/bin/env python3
"""
CyberLearn — Pont PTY (terminal réel) basé uniquement sur la stdlib Python.

Pourquoi en Python ? node-pty est un module natif qui exige une compilation
(gcc, headers...). Ce pont offre exactement la même chose — un vrai
pseudo-terminal relié au shell système — avec la bibliothèque standard de
Python 3, disponible sur toute Debian/Ubuntu. Aucune compilation requise.

Protocole (stdin/stdout en lignes JSON) :
  Entrée  (Node -> Python) :
    {"type":"input","data":"ls\n"}
    {"type":"resize","cols":120,"rows":32}
    {"type":"exit"}
  Sortie  (Python -> Node) :
    {"type":"data","data":"<base64 des octets du PTY>"}   # sortie du shell
    {"type":"exit","code":0}                              # shell terminé
    {"type":"error","message":"..."}
"""
import base64
import fcntl
import json
import os
import pty
import select
import signal
import struct
import sys
import termios


def set_winsize(fd, cols, rows):
    """Redimensionne le pseudo-terminal (ioctl TIOCSWINSZ)."""
    winsz = struct.pack("HHHH", rows, cols, 0, 0)
    fcntl.ioctl(fd, termios.TIOCSWINSZ, winsz)


def main():
    shell = os.environ.get("SHELL") or "/bin/bash"
    if not os.path.exists(shell):
        shell = "/bin/bash"
    cwd = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~")
    if not os.path.isdir(cwd):
        cwd = os.path.expanduser("~")

    pid, master_fd = pty.fork()
    if pid == 0:
        # --- Processus enfant : le shell, dans sa propre session/tty ---
        os.chdir(cwd)
        env = dict(os.environ)
        env["TERM"] = "xterm-256color"
        env.setdefault("PS1", r"\u@\h:\w\$ ")
        try:
            os.execvpe(shell, [shell, "-l"], env)
        except Exception:
            os.execvpe("/bin/bash", ["/bin/bash", "-l"], env)
        os._exit(127)

    # --- Processus parent : pont entre stdin/stdout Node et le PTY ---
    set_winsize(master_fd, 120, 32)
    os.set_blocking(master_fd, False)
    os.set_blocking(sys.stdin.fileno(), False)

    out = sys.stdout

    def send(obj):
        out.write(json.dumps(obj) + "\n")
        out.flush()

    send({"type": "ready", "pid": pid, "shell": shell})

    stdin_buf = b""
    child_done = False

    while True:
        try:
            rlist, _, _ = select.select([master_fd, sys.stdin.fileno()], [], [], 0.25)
        except (OSError, ValueError):
            break

        # --- Lecture des ordres depuis Node ---
        if sys.stdin.fileno() in rlist:
            try:
                chunk = os.read(sys.stdin.fileno(), 65536)
            except OSError:
                chunk = b""
            if not chunk:
                # Node a fermé le canal : on termine proprement le shell.
                try:
                    os.write(master_fd, b"exit\n")
                except OSError:
                    pass
                break
            stdin_buf += chunk
            while b"\n" in stdin_buf:
                line, stdin_buf = stdin_buf.split(b"\n", 1)
                line = line.strip()
                if not line:
                    continue
                try:
                    msg = json.loads(line.decode("utf-8", "replace"))
                except Exception:
                    continue
                mtype = msg.get("type")
                if mtype == "input":
                    try:
                        os.write(master_fd, str(msg.get("data", "")).encode("utf-8", "replace"))
                    except OSError:
                        pass
                elif mtype == "resize":
                    try:
                        set_winsize(master_fd, int(msg.get("cols", 120)), int(msg.get("rows", 32)))
                    except Exception:
                        pass
                elif mtype == "exit":
                    try:
                        os.write(master_fd, b"exit\n")
                    except OSError:
                        pass
                    stdin_buf = b""
                    break

        # --- Lecture de la sortie du shell ---
        if master_fd in rlist:
            try:
                data = os.read(master_fd, 65536)
            except OSError:
                data = b""
            if data:
                send({"type": "data", "data": base64.b64encode(data).decode("ascii")})
            else:
                child_done = True

        # --- Le shell est-il terminé ? ---
        try:
            wpid, status = os.waitpid(pid, os.WNOHANG)
            if wpid == pid:
                code = os.waitstatus_to_exitcode(status)
                send({"type": "exit", "code": code})
                break
        except ChildProcessError:
            break
        except OSError:
            if child_done:
                break

    try:
        os.kill(pid, signal.SIGTERM)
    except OSError:
        pass
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
