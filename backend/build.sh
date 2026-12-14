#!/usr/bin/env bash
# Render build command:  bash build.sh   (runs on every deploy)
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
python manage.py create_admin
if [ "${SEED_DEMO_EVENTS:-}" = "True" ]; then
  python manage.py seed_demo --events-only
fi