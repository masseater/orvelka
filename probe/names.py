import socket, struct
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.bind(("203.0.113.99", 53))
while True:
    q, who = s.recvfrom(1500)
    i, labels = 12, []
    while q[i]:
        labels.append(q[i + 1:i + 1 + q[i]].decode()); i += q[i] + 1
    kind = struct.unpack("!H", q[i + 1:i + 3])[0]
    name = ".".join(labels)
    data = b""
    if name == "stun.test" and kind == 1: data = socket.inet_aton("203.0.113.99")
    if name == "stun.test" and kind == 28: data = socket.inet_pton(socket.AF_INET6, "2001:db8:ffff::9")
    answer = b"\xc0\x0c" + struct.pack("!HHIH", kind, 1, 60, len(data)) + data if data else b""
    s.sendto(q[:2] + struct.pack("!HHHHH", 0x8180 if name == "stun.test" else 0x8183, 1, 1 if data else 0, 0, 0) + q[12:i + 5] + answer, who)
    print("asked", name, kind, flush=True)
