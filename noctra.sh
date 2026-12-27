#!/usr/bin/env bash
# Noctra Shield — control script (Linux systemd & Termux manual)
cd "$(dirname "$0")" || exit 1
PORT=3000
BOT_LOG=/tmp/noctra-bot.log
DASH_LOG=/tmp/noctra-dash.log

have_systemd() { command -v systemctl >/dev/null 2>&1 && systemctl cat noctra-dashboard >/dev/null 2>&1; }
stop_manual() { pkill -f "node src/index\.js" 2>/dev/null; pkill -f "node dashboard\.js" 2>/dev/null; }
wait_up() {
  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
    curl -sf -o /dev/null -m 2 "http://127.0.0.1:$PORT/" && return 0
    sleep 1
  done
  return 1
}
lan_ip() {
  local ip
  ip=$(hostname -I 2>/dev/null | awk '{print $1}')
  [ -z "$ip" ] && ip=$(ifconfig wlan0 2>/dev/null | awk '/inet /{print $2}')
  [ -z "$ip" ] && ip=$(ip -4 addr show 2>/dev/null | awk '/inet /{print $2}' | cut -d/ -f1 | grep -v '^127' | head -1)
  echo "$ip"
}
urls() {
  local ip; ip=$(lan_ip)
  echo "▶ Dashboard : http://localhost:$PORT"
  if curl -sf -o /dev/null -m 2 "http://127.0.0.1:80/"; then
    [ -n "$ip" ] && echo "▶ LAN (HP)  : http://$ip/"
  else
    echo "▶ Publik    : ./noctra.sh tunnel"
  fi
}
do_start() {
  if have_systemd; then
    sudo systemctl restart noctra-bot noctra-dashboard
  else
    stop_manual; sleep 1
    nohup node src/index.js > "$BOT_LOG" 2>&1 &
    nohup node dashboard.js > "$DASH_LOG" 2>&1 &
  fi
  if wait_up; then echo "✅ Noctra Shield jalan"; urls; else echo "❌ Gagal start — log:"; tail -5 "$DASH_LOG" 2>/dev/null; fi
}
do_stop() {
  if have_systemd; then sudo systemctl stop noctra-bot noctra-dashboard; else stop_manual; fi
  echo "🛑 Noctra Shield berhenti"
}
do_status() {
  if have_systemd; then systemctl is-active noctra-bot noctra-dashboard; else pgrep -af "node (src/index\.js|dashboard\.js)" || echo "stopped"; fi
  curl -sf -o /dev/null -m 2 "http://127.0.0.1:$PORT/" && echo "HTTP :3000 OK" || echo "HTTP :3000 DOWN"
}
do_log() {
  if have_systemd; then sudo journalctl -u noctra-bot -f; else tail -f "$BOT_LOG"; fi
}
do_tunnel() {
  if command -v cloudflared >/dev/null 2>&1; then
    exec cloudflared tunnel --url "http://localhost:$PORT"
  else
    echo "cloudflared belum ada. Install:"
    if command -v pkg >/dev/null 2>&1; then echo "  pkg install cloudflared -y"
    else echo "  wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && sudo dpkg -i cloudflared-linux-amd64.deb"; fi
    exit 1
  fi
}
case "${1:-start}" in
  start)   do_start ;;
  stop)    do_stop ;;
  restart) do_stop; sleep 1; do_start ;;
  status)  do_status ;;
  log)     do_log ;;
  tunnel)  do_tunnel ;;
  *) echo "pakai: ./noctra.sh {start|stop|restart|status|log|tunnel}"; exit 1 ;;
esac
