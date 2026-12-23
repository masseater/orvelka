set -e
for n in sixnet sixra sixrb sixpa sixpb; do ip netns del $n 2>/dev/null || true; ip netns add $n; ip -n $n link set lo up; done
ip -n sixnet addr add 203.0.113.99/32 dev lo
ip -n sixnet addr add 2001:db8:ffff::9/128 dev lo
ip netns exec sixnet sysctl -qw net.ipv4.ip_forward=1 net.ipv6.conf.all.forwarding=1
i=0
for h in a b; do
  i=$((i+1))
  ip link add wan$h netns sixr$h type veth peer name up$h netns sixnet
  ip -n sixnet link set up$h up
  ip -n sixr$h link set wan$h up
  ip -n sixnet addr add 203.0.$i.1/24 dev up$h
  ip -n sixr$h addr add 203.0.$i.2/24 dev wan$h
  ip -n sixnet addr add 2001:db8:f$h::1/64 dev up$h nodad
  ip -n sixr$h addr add 2001:db8:f$h::2/64 dev wan$h nodad
  ip -n sixr$h route add default via 203.0.$i.1
  ip -n sixr$h -6 route add default via 2001:db8:f$h::1
  ip link add lan$h netns sixr$h type veth peer name eth0 netns sixp$h
  ip -n sixr$h link set lan$h up
  ip -n sixp$h link set eth0 up
  ip -n sixr$h addr add 192.168.$i.1/24 dev lan$h
  ip -n sixp$h addr add 192.168.$i.2/24 dev eth0
  ip -n sixp$h route add default via 192.168.$i.1
  if [ "$1" != v4 ]; then
    ip -n sixr$h addr add 2001:db8:$h::1/64 dev lan$h nodad
    ip -n sixp$h addr add 2001:db8:$h::2/64 dev eth0 nodad
    ip -n sixp$h -6 route add default via 2001:db8:$h::1
    ip -n sixnet -6 route add 2001:db8:$h::/64 via 2001:db8:f$h::2
  fi
  ip netns exec sixr$h sysctl -qw net.ipv4.ip_forward=1 net.ipv6.conf.all.forwarding=1
  ip netns exec sixr$h nft -f - <<NFT
table inet wall {
  chain forward { type filter hook forward priority 0; policy drop;
    iifname "lan$h" accept
    ct state established,related accept
  }
  chain post { type nat hook postrouting priority 100;
    meta nfproto ipv4 oifname "wan$h" masquerade random,fully-random
  }
}
NFT
done
