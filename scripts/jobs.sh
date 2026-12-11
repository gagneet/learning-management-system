#!/usr/bin/env bash
# LMS scheduled jobs as systemd timers (OPS-2). Units live in deploy/systemd/.
#   sudo scripts/jobs.sh install    copy the units to /etc/systemd/system, enable and start the timers
#   sudo scripts/jobs.sh start|stop start or stop every LMS timer (stop also disables, so it stays off after a reboot)
#   scripts/jobs.sh status          timers, next and last run
#   scripts/jobs.sh logs            last 50 lines of job output
#   sudo scripts/jobs.sh run NAME   run one job now (e.g. closeExpiredSessions)
#   sudo scripts/jobs.sh uninstall  stop and remove the units
# ../ubuntu-serverctl.sh start|stop lms --apply does the same start/stop together with the app.
set -euo pipefail
SRC="$(cd "$(dirname "$0")/../deploy/systemd" && pwd)"
DEST=/etc/systemd/system
TIMERS=(); for f in "$SRC"/lms-job-*.timer; do TIMERS+=("$(basename "$f")"); done

case "${1:-status}" in
  install)
    install -m 644 "$SRC"/lms-job@.service "$SRC"/lms-job-*.timer "$DEST"/
    systemctl daemon-reload
    systemctl enable --now "${TIMERS[@]}" ;;
  start) systemctl enable --now "${TIMERS[@]}" ;;
  stop) systemctl disable --now "${TIMERS[@]}" ;;
  status) systemctl list-timers --all 'lms-job-*' ;;
  logs) journalctl -u 'lms-job@*' -n 50 --no-pager ;;
  run) systemctl start "lms-job@${2:?job name, e.g. closeExpiredSessions}.service"; journalctl -u "lms-job@$2" -n 5 --no-pager ;;
  uninstall)
    systemctl disable --now "${TIMERS[@]}" || true
    for t in "${TIMERS[@]}"; do rm -f "$DEST/$t"; done
    rm -f "$DEST"/lms-job@.service
    systemctl daemon-reload ;;
  *) sed -n 2,9p "$0"; exit 2 ;;
esac
