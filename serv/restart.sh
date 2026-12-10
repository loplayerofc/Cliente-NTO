#!/bin/bash
while true; do
  ./otx > data/logs/output.log &
  PID=$!
  echo $PID > otx.pid
  wait $PID
  sleep 5
done