# Rodar e publicar

## No PC (Docker)

```powershell
docker compose up -d --build              # a primeira vez, ou quando o Dockerfile mudar
docker compose exec web php tests/run.php # testes
```

Abra <http://localhost:8090/webrpg/>. A pasta do projeto é montada no container, então editar um arquivo já vale ao recarregar. A porta 8081 é do Family Games e a 8082 já está ocupada neste PC. Para usar outra: `WEB_PORT=8095 docker compose up -d`.

A planta das alas abre em <http://localhost:8090/webrpg/ferramentas/planta.php?ala=9>, só no PC: o `deploy/apache.conf` de produção não publica `tools/`.

O banco fica num volume do Docker (`webrpg_db`), não na pasta `data/`.

## Em verticegames.com/webrpg (PHP nativo)

Para o mesmo servidor Debian 13 do Family Games, com Apache e PHP já no ar. Rode como `root`.

**Como está montado (2026-12-06):** o código fica em `/usr/local/castelo_lume`, com dono `root`. A deploy key do GitHub é do `root` (`/root/.ssh/castelo_lume`, só leitura em `danielzt/WebRPG`), igual ao Family Games. O endereço público é `/webrpg/`.

### 1. Pacotes

Já estão instalados por causa do Family Games (`php-sqlite3`, `php-mbstring`, `sqlite3`). Confira com `php -v`, que precisa ser 8.2 ou mais novo.

### 2. Código

O repositório é privado, então o servidor precisa de uma chave só de leitura, separada da do Family Games:

```bash
ssh-keygen -t ed25519 -f /root/.ssh/castelo_lume -N ""
cat /root/.ssh/castelo_lume.pub
```

Cole a chave em GitHub → `danielzt/WebRPG` → Settings → Deploy keys → Add deploy key (**sem** marcar "write access"). Depois:

```bash
GIT_SSH_COMMAND="ssh -i /root/.ssh/castelo_lume" git clone git@github.com:danielzt/WebRPG.git /usr/local/castelo_lume
cd /usr/local/castelo_lume
git config core.sshCommand "ssh -i /root/.ssh/castelo_lume"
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
install -d -o www-data -g www-data /var/backups/castelo_lume
cat > /etc/cron.d/castelo_lume <<'EOF'
20 3 * * * www-data sqlite3 /usr/local/castelo_lume/data/jogo.sqlite ".backup /var/backups/castelo_lume/jogo-$(date +\%u).sqlite"
EOF
```

## Atualizar

Do Windows (ou pedindo ao Claude "faz o deploy"; `/subir-producao` testa, commita, envia e publica de uma vez):

```powershell
ssh castelo-lume-deploy
```

Responde a saída do `git pull` (por exemplo `Already up to date.`). O servidor puxa do `origin` (`danielzt/WebRPG`): o código precisa estar lá antes. Sem build e sem reiniciar o Apache (só repita o passo 3 se `deploy/apache.conf` mudar).

Direto no servidor, como `root`, também vale: `cd /usr/local/castelo_lume && git pull --ff-only`.

### Como o atalho funciona

É o mesmo esquema do Family Games: a pasta e a deploy key do GitHub são do `root`, e uma chave SSH só para o deploy deixa o `zanutti` rodar **apenas** esse `git pull`, como root, via sudo.

**No Windows**, gere a chave (sem senha) e acrescente o atalho em `~/.ssh/config`:

```powershell
ssh-keygen -t ed25519 -f $HOME\.ssh\castelo_lume_deploy -N '""'
Get-Content $HOME\.ssh\castelo_lume_deploy.pub
```

```
Host castelo-lume-deploy
    HostName verticegames.com
    Port 1984
    User zanutti
    IdentityFile ~/.ssh/castelo_lume_deploy
    IdentitiesOnly yes
    RequestTTY no
```

**No servidor**, como `root`:

```bash
# o zanutti pode rodar só este comando como root, sem senha
echo 'zanutti ALL=(root) NOPASSWD: /usr/bin/git -C /usr/local/castelo_lume pull --ff-only' > /etc/sudoers.d/castelo-lume-deploy
chmod 440 /etc/sudoers.d/castelo-lume-deploy && visudo -c
# o git recusa repositório de outro dono quando chamado via sudo
git config --system --add safe.directory /usr/local/castelo_lume
```

E uma linha nova em `/home/zanutti/.ssh/authorized_keys` (dono `zanutti`, `chmod 600`) que prende a chave ao comando:

```
command="sudo -n /usr/bin/git -C /usr/local/castelo_lume pull --ff-only 2>&1",no-pty,no-port-forwarding,no-agent-forwarding,no-X11-forwarding ssh-ed25519 AAAA... castelo-lume-deploy
```

`AAAA...` é o conteúdo de `castelo_lume_deploy.pub`. Para revogar, apague a linha.

## Se der errado

- `{"error":"Erro no servidor."}`: veja `tail /var/log/apache2/error.log`. Quase sempre é a permissão de `data/`.
- Desligar o jogo: `a2disconf webrpg && systemctl reload apache2`. O resto do site não muda.
