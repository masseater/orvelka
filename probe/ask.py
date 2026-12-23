import os, socket, struct
print("names", [a[4][0] for a in socket.getaddrinfo("stun.test", 3478, type=socket.SOCK_DGRAM)])
for fam, addr in ((socket.AF_INET, "203.0.113.99"), (socket.AF_INET6, "2001:db8:ffff::9")):
    s = socket.socket(fam, socket.SOCK_DGRAM); s.settimeout(2)
    try:
        s.sendto(struct.pack("!HHI", 1, 0, 0x2112A442) + os.urandom(12), (addr, 3478))
        print(addr, "answered", len(s.recvfrom(2048)[0]))
    except OSError as e:
        print(addr, repr(e))
