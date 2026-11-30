# Deploy VPS — Rosibel (site + ERP)

Produção: **https://rosibel.leadacademy.com.br** · host `206.189.235.229` · Docker Swarm + Traefik (rede `Aiido`).

Status (2026-11-30): stack `rosibel` com `rosibel_site` (nginx) + `rosibel_erp` (Next.js). SQLite em `/var/lib/rosibel-erp/data`. Segredos em `/root/rosibel-erp.env` (não versionar).

## Arquitetura

| Serviço | Imagem | Função |
|---|---|---|
| `rosibel_site` | `nginx:1.27-alpine` | Site estático (`/`, `/links`, `/media`, …) em `/var/www/rosibel` |
| `rosibel_erp` | `rosibel-erp:latest` | Next.js ERP (`/auth`, `/o`, `/p`, `/tv`, `/vitrine`, `/api`, `/_next`) |

Traefik: router ERP `priority=100` (PathPrefix) · site `priority=10` (Host). TLS Let’s Encrypt.

Persistência ERP:

- SQLite: `/var/lib/rosibel-erp/data/prod.db`
- Uploads: `/var/lib/rosibel-erp/uploads`
- Segredos: `/root/rosibel-erp.env` (chmod 600, **nunca** no git)

## Pré-requisitos no servidor

- Swarm ativo, rede overlay `Aiido`, Traefik com `letsencryptresolver`
- Arquivos: `/root/rosibel.yaml`, `/root/rosibel-nginx.conf`, `/root/rosibel-erp.env`

Exemplo `/root/rosibel-erp.env` (gerar secret forte):

```bash
AUTH_SECRET="$(openssl rand -hex 32)"
```

## Build + deploy (manager)

```bash
# 1) Código (branch do PR)
cd /opt/rosibel-src
git fetch origin cursor/erp-sistema-80b1
git checkout cursor/erp-sistema-80b1
git pull --ff-only

# 2) Sync site estático
rsync -a --delete public/ /var/www/rosibel/
# manter links/media; public/ já contém index + links + media

# 3) Build imagem
docker build -t rosibel-erp:latest .

# 4) Stack
cp deploy/rosibel.stack.yaml /root/rosibel.yaml
mkdir -p /var/lib/rosibel-erp/data /var/lib/rosibel-erp/uploads
set -a && . /root/rosibel-erp.env && set +a
docker stack deploy -c /root/rosibel.yaml rosibel
```

Primeira subida: entrypoint roda `prisma db push` + seed demo se o banco estiver vazio.

## Smoke HTTPS

```bash
curl -sI https://rosibel.leadacademy.com.br/ | head -5
curl -sI https://rosibel.leadacademy.com.br/links/ | head -5
curl -sI https://rosibel.leadacademy.com.br/auth | head -5
curl -sI https://rosibel.leadacademy.com.br/vitrine | head -5
curl -sI https://rosibel.leadacademy.com.br/tv/demo-tv-fabrica | head -5
```

Login demo (seed): `admin@rosibel.local` / `admin123` — trocar em produção real.

## Atualizar só o site

```bash
rsync -a --delete /opt/rosibel-src/public/ /var/www/rosibel/
docker service update --force rosibel_site
```

## Atualizar ERP

```bash
cd /opt/rosibel-src && git pull && docker build -t rosibel-erp:latest .
docker service update --force rosibel_erp
```

## Rollback

```bash
# voltar só ao nginx (comentar/remover serviço erp no yaml) e redeploy
docker service scale rosibel_erp=0
```

Sem deploy VPS automático no CI — só sob pedido explícito.
