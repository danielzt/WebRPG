# Rodar e publicar

## No PC (Docker)

```powershell
docker compose up -d --build              # a primeira vez, ou quando o Dockerfile mudar
docker compose exec web php tests/run.php # testes
```

Abra <http://localhost:8090/webrpg/>. A pasta do projeto é montada no container, então editar um arquivo já vale ao recarregar. A porta 8081 é do Family Games e a 8082 já está ocupada neste PC. Para usar outra: `WEB_PORT=8095 docker compose up -d`.

O banco fica num volume do Docker (`webrpg_db`), não na pasta `data/`.

## Em verticegames.com/webrpg (PHP nativo)

Para o mesmo servidor Debian 13 do Family Games, com Apache e PHP já no ar. Rode como `root`.

### 1. Pacotes

Já estão instalados por causa do Family Games (`php-sqlite3`, `php-mbstring`, `sqlite3`). Confira com `php -v`, que precisa ser 8.2 ou mais novo.

### 2. Código

O repositório é privado, então o servidor precisa de uma chave só de leitura, separada da do Family Games:

```bash
ssh-keygen -t ed25519 -f /root/.ssh/webrpg -N ""
cat /root/.ssh/webrpg.pub
```

Cole a chave em GitHub → `danielzt/WebRPG` → Settings → Deploy keys → Add deploy key (**sem** marcar "write access"). Depois:

```bash
GIT_SSH_COMMAND="ssh -i /root/.ssh/webrpg" git clone git@github.com:danielzt/WebRPG.git /usr/local/webrpg
cd /usr/local/webrpg
git config core.sshCommand "ssh -i /root/.ssh/webrpg"
chown www-data:www-data data      # onde o banco é criado
```

### 3. Apache

```bash
cp deploy/apache.conf /etc/apache2/conf-available/webrpg.conf
a2enconf webrpg
apache2ctl configtest && systemctl reload apache2
```

### 4. Conferir

```bash
curl -s https://verticegames.com/webrpg/api/ola      # {"ola":"Castelo Lume","sqlite":"..."}
curl -sI https://verticegames.com/webrpg/data/       # deve ser 404: o banco fica fora da web
```

### 5. Backup diário

```bash
install -d -o www-data -g www-data /var/backups/webrpg
cat > /etc/cron.d/webrpg <<'EOF'
20 3 * * * www-data sqlite3 /usr/local/webrpg/data/jogo.sqlite ".backup /var/backups/webrpg/jogo-$(date +\%u).sqlite"
EOF
```

## Atualizar

Direto no servidor, como `root`: `cd /usr/local/webrpg && git pull --ff-only`. Sem build e sem reiniciar o Apache (só repita o passo 3 se `deploy/apache.conf` mudar).

Um atalho `ssh webrpg-deploy` igual ao do Family Games (chave só para o deploy, presa ao comando `git pull` via sudo) pode ser montado copiando a seção "Como o atalho funciona" do `docs/deploy.md` de lá, trocando `familygames` por `webrpg`. Ainda não foi feito.

## Se der errado

- `{"error":"Erro no servidor."}`: veja `tail /var/log/apache2/error.log`. Quase sempre é a permissão de `data/`.
- Desligar o jogo: `a2disconf webrpg && systemctl reload apache2`. O resto do site não muda.
