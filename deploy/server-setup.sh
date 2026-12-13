#!/usr/bin/env bash
# One-time setup of a new Lightsail server (Ubuntu 24.04 LTS), as the "ubuntu" user, after
# cloning the code to /opt/boldstone/app (deploy/README.md, step 4):
#   bash /opt/boldstone/app/deploy/server-setup.sh
# Safe to run again.
#
# REPO_URL: only used if the code isn't cloned yet. For a private repository use the SSH
# address with a deploy key (README.md, step 4).
set -euo pipefail
REPO_URL="${REPO_URL:-https://github.com/ketki-mude/boldstone-coffee-investments.git}"
APP_DIR=/opt/boldstone/app
# No questions while installing (Ubuntu would otherwise ask which services to restart).
APT="sudo DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get -y -q"
sudo mkdir -p /etc/needrestart/conf.d
echo "\$nrconf{restart} = 'a';" | sudo tee /etc/needrestart/conf.d/99-boldstone.conf >/dev/null

echo "→ Swap (2 GB): building the website needs more memory than a 2 GB server has free"
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "→ Docker (from Docker's own package repository)"
if ! command -v docker >/dev/null; then
  $APT update
  $APT install ca-certificates curl git
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  $APT update
  $APT install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  sudo usermod -aG docker "$USER"
fi

echo "→ Automatic security updates"
$APT install unattended-upgrades
sudo dpkg-reconfigure -f noninteractive unattended-upgrades

echo "→ The code, in $APP_DIR"
sudo mkdir -p /opt/boldstone
sudo chown "$USER":"$USER" /opt/boldstone
if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO_URL" "$APP_DIR"
fi
chmod +x "$APP_DIR/deploy/deploy.sh"

cat <<'DONE'

✓ Server ready.
Next:
  1. Log out and back in (so "docker" works without sudo).
  2. cd /opt/boldstone/app/deploy && cp .env.example .env && nano .env
  3. ./deploy.sh
DONE
