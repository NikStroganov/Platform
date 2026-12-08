#!/bin/sh
exec /usr/sbin/logrotate --force --state /dev/null "$1"
