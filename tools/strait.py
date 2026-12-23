import fcntl
import heapq
import os
import random
import select
import struct
import subprocess
import sys
import time

TUNSETIFF = 0x400454CA
TUN = 0x0001 | 0x1000
NET = "10.9.0"


def ip(*args):
    subprocess.run(["ip", *args], check=True)


def dig(name):
    fd = os.open("/dev/net/tun", os.O_RDWR | os.O_NONBLOCK)
    fcntl.ioctl(fd, TUNSETIFF, struct.pack("16sH", name.encode(), TUN))
    return fd


def raise_link(name, address, *where):
    ip(*where, "addr", "add", f"{address}/24", "dev", name)
    ip(*where, "link", "set", name, "mtu", "1500", "up")


def flow(packet, src, dst):
    from_port, to_port = struct.unpack_from("!HH", packet, (packet[0] & 15) * 4)
    return packet[9], frozenset(((src, from_port), (dst, to_port)))


def clear(count):
    for n in range(1, count + 1):
        subprocess.run(["ip", "netns", "del", f"ship{n}"], stderr=subprocess.DEVNULL)


def main():
    count = int(sys.argv[1])
    weather = [float(v) for v in sys.argv[2:]]
    clear(count)
    shores = {1: dig("strait0")}
    raise_link("strait0", f"{NET}.1")
    for n in range(1, count + 1):
        ship, tun = f"ship{n}", f"strait{n}"
        shores[n + 1] = dig(tun)
        ip("netns", "add", ship)
        ip("link", "set", tun, "netns", ship)
        raise_link(tun, f"{NET}.{n + 1}", "-n", ship)
        ip("-n", ship, "link", "set", "lo", "up")
        ip("-n", ship, "route", "add", "default", "via", f"{NET}.1")
    who = {fd: n for n, fd in shores.items()}
    waiting, cuts, flows, dead, order = [], {}, set(), set(), 0
    print("ready", flush=True)
    while True:
        wait = max(0, waiting[0][0] - time.monotonic()) if waiting else None
        ready, _, _ = select.select([*who, sys.stdin], [], [], wait)
        now = time.monotonic()
        for fd in ready:
            if fd is sys.stdin:
                orders = os.read(0, 4096).decode()
                if not orders:
                    clear(count)
                    return
                for word, *rest in (line.split() for line in orders.splitlines()):
                    if word == "weather":
                        weather = [float(v) for v in rest]
                    elif word == "cut":
                        cuts[frozenset((int(rest[0]) + 1, int(rest[1]) + 1))] = now + float(rest[2]) / 1000
                    elif word == "sunder":
                        dead |= {f for f in flows if any(ship == int(rest[0]) + 1 for ship, _ in f[1])}
                continue
            try:
                packet = os.read(fd, 2048)
            except BlockingIOError:
                continue
            if packet[0] >> 4 != 4 or packet[16:19] != bytes(int(v) for v in NET.split(".")):
                continue
            src, dst = who[fd], packet[19]
            if dst not in shores:
                continue
            at = now
            known = flow(packet, src, dst)
            flows.add(known)
            if known in dead or cuts.get(frozenset((src, dst)), 0) > now:
                continue
            if src > 1 and dst > 1:
                delay, sway, loss, every, last, more = [*weather, *[0] * 6][:6]
                if random.random() < loss:
                    continue
                at += (delay + random.expovariate(1) * sway * 0.5) / 1000
                if every and (now * 1000) % every < last:
                    at += more * random.uniform(0.5, 1) / 1000
            order += 1
            heapq.heappush(waiting, (at, order, dst, packet))
        now = time.monotonic()
        while waiting and waiting[0][0] <= now:
            _, _, dst, packet = heapq.heappop(waiting)
            try:
                os.write(shores[dst], packet)
            except OSError:
                pass


main()
