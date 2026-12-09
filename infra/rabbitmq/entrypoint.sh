#!/bin/sh
# Starts the broker and gives each service its own user (ADR-001): a service can only touch the exchanges and
# queues it owns, so a stolen credential does not expose the others. The veridt user stays for operations.
set -eu

# user:own queue prefix:extra resources the user may use besides veridt.events and the default/reply ones.
grant() {
  user=$1 prefix=$2 extra=${3:-}
  password=$(printenv "RABBITMQ_$(echo "$user" | tr 'a-z-' 'A-Z_')_PASSWORD")
  rabbitmqctl -q add_user "$user" "$password" 2>/dev/null || rabbitmqctl -q change_password "$user" "$password"
  pattern="^(veridt\\.events|amq\\.default|amq\\.gen-.*${prefix:+|$prefix\\..*}${extra:+|$extra})\$"
  rabbitmqctl -q set_permissions "$user" "$pattern" "$pattern" "$pattern"
}

docker-entrypoint.sh rabbitmq-server &
broker=$!
until rabbitmq-diagnostics -q check_running >/dev/null 2>&1; do sleep 1; done

grant identity ''
grant payments payments
grant notification notification
grant records records
grant capture capture 'veridt\.video'
grant capture-video-worker capture 'veridt\.video'
grant capture-screenshot-worker capture
touch /tmp/users-ready
wait "$broker"
