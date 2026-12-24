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
TUN_WITHOUT_HEADER = 0x0001 | 0x1000
NET = "10.9.0"
HOST = 1


def ip(*args):
    subprocess.run(["ip", *args], check=True)


def open_tun(name):
    fd = os.open("/dev/net/tun", os.O_RDWR | os.O_NONBLOCK)
    fcntl.ioctl(fd, TUNSETIFF, struct.pack("16sH", name.encode(), TUN_WITHOUT_HEADER))
    return fd


def bring_up(name, address, *namespace):
    ip(*namespace, "addr", "add", f"{address}/24", "dev", name)
    ip(*namespace, "link", "set", name, "mtu", "1500", "up")


def connection_of(packet, src, dst):
    src_port, dst_port = struct.unpack_from("!HH", packet, (packet[0] & 15) * 4)
    return packet[9], frozenset(((src, src_port), (dst, dst_port)))


def remove_namespaces(pcs):
    for n in range(1, pcs + 1):
        subprocess.run(["ip", "netns", "del", f"pc{n}"], stderr=subprocess.DEVNULL)


def create_namespaces(pcs):
    tun_of = {HOST: open_tun("line0")}
    bring_up("line0", f"{NET}.{HOST}")
    for n in range(1, pcs + 1):
        pc, tun = f"pc{n}", f"line{n}"
        tun_of[n + 1] = open_tun(tun)
        ip("netns", "add", pc)
        ip("link", "set", tun, "netns", pc)
        bring_up(tun, f"{NET}.{n + 1}", "-n", pc)
        ip("-n", pc, "link", "set", "lo", "up")
        ip("-n", pc, "route", "add", "default", "via", f"{NET}.{HOST}")
    return tun_of


def main():
    pcs = int(sys.argv[1])
    quality = [float(v) for v in sys.argv[2:]]
    delay_ms, jitter_ms, loss, burst_every_ms, burst_lasts_ms, burst_delay_ms = [*quality, *[0] * 6][:6]
    remove_namespaces(pcs)
    tun_of = create_namespaces(pcs)
    address_of = {fd: n for n, fd in tun_of.items()}
    on_the_way, cut_until, connections, dropped, order = [], {}, set(), set(), 0
    print("ready", flush=True)
    while True:
        wait = max(0, on_the_way[0][0] - time.monotonic()) if on_the_way else None
        ready, _, _ = select.select([*address_of, sys.stdin], [], [], wait)
        now = time.monotonic()
        for fd in ready:
            if fd is sys.stdin:
                orders = os.read(0, 4096).decode()
                if not orders:
                    remove_namespaces(pcs)
                    return
                for word, *rest in (line.split() for line in orders.splitlines()):
                    if word == "cut":
                        a, b, ms = int(rest[0]), int(rest[1]), float(rest[2])
                        cut_until[frozenset((a + 1, b + 1))] = now + ms / 1000
                    elif word == "drop":
                        dropped |= {c for c in connections if any(address == int(rest[0]) + 1 for address, _ in c[1])}
                    elif word == "restore":
                        cut_until.clear()
                        dropped.clear()
                continue
            try:
                packet = os.read(fd, 2048)
            except BlockingIOError:
                continue
            if packet[0] >> 4 != 4 or packet[16:19] != bytes(int(v) for v in NET.split(".")):
                continue
            src, dst = address_of[fd], packet[19]
            if dst not in tun_of:
                continue
            arrives_at = now
            connection = connection_of(packet, src, dst)
            connections.add(connection)
            if connection in dropped or cut_until.get(frozenset((src, dst)), 0) > now:
                continue
            between_pcs = HOST not in (src, dst)
            if between_pcs:
                if random.random() < loss:
                    continue
                arrives_at += (delay_ms + random.expovariate(1) * jitter_ms * 0.5) / 1000
                if burst_every_ms and (now * 1000) % burst_every_ms < burst_lasts_ms:
                    arrives_at += burst_delay_ms * random.uniform(0.5, 1) / 1000
            order += 1
            heapq.heappush(on_the_way, (arrives_at, order, dst, packet))
        now = time.monotonic()
        while on_the_way and on_the_way[0][0] <= now:
            _, _, dst, packet = heapq.heappop(on_the_way)
            try:
                os.write(tun_of[dst], packet)
            except OSError:
                pass


main()
