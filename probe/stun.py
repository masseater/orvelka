import socket, struct, threading, sys
def serve(fam, addr):
    s = socket.socket(fam, socket.SOCK_DGRAM); s.bind((addr, 3478))
    while True:
        data, who = s.recvfrom(2048)
        if len(data) < 20: continue
        t, n, magic = struct.unpack("!HHI", data[:8]); tid = data[8:20]
        ip = socket.inet_pton(fam, who[0].split("%")[0]); port = who[1] ^ (magic >> 16)
        key = struct.pack("!I", magic) + tid
        x = bytes(a ^ b for a, b in zip(ip, key))
        val = struct.pack("!BBH", 0, 1 if fam == socket.AF_INET else 2, port) + x
        attr = struct.pack("!HH", 0x0020, len(val)) + val
        s.sendto(struct.pack("!HHI", 0x0101, len(attr), magic) + tid + attr, who)
        print(who[0], who[1], flush=True)
threading.Thread(target=serve, args=(socket.AF_INET, "203.0.113.99"), daemon=True).start()
serve(socket.AF_INET6, "2001:db8:ffff::9")
