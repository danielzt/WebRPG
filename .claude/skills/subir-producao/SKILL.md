---
name: subir-producao
description: Testa, faz commit direto no main, envia ao GitHub (origin) e publica em verticegames.com/webrpg com ssh castelo-lume-deploy.
disable-model-invocation: true
---

# Subir para produção

Digitar `/subir-producao` é a autorização do usuário para este commit, push e deploy, só desta vez.
O commit vai direto no `main`, sem branch (como manda o AGENTS.md).

Pare e avise, sem commitar nem publicar, se qualquer passo falhar.

1. **Conferir o estado**
   - `git status --short` e `git branch --show-current`. Tem que estar no `main`; se não estiver, pare e pergunte.
   - `git fetch origin` e confira que o `main` local não está atrás de `origin/main` (`git status -sb`). Se estiver, pare e pergunte.
   - Nada para commitar e nada à frente do `origin/main`: diga que não há o que subir e pare.
   - Nunca inclua `.env`, `data/`, `.claude/settings.local.json`, `.claude/worktrees/` nem arquivos com segredo. Na dúvida sobre um arquivo, pergunte.

2. **Testar**
   - `docker compose exec -T web php tests/run.php` precisa terminar em `ok`.
   - `node --check` em cada arquivo `public/*.js` e `public/js/*.js` alterado (não em `public/vendor/`).
   - `node --test tests/js` (testes unitários do JS; pedem o servidor local no ar) precisa terminar sem falhas.

3. **Commit no main**
   - `git add` só dos arquivos do trabalho (por nome ou pasta: `public`, `src`, `tests`, `docs`, `tools`, `deploy`, `docker`, `.claude/skills`, e os arquivos da raiz que mudaram, como `AGENTS.md`, `README.md`, `Dockerfile`, `compose.yaml`), nunca `git add -A` às cegas.
   - Mensagem em português, curta, dizendo o que muda para quem joga (e o marco, se fechar um). Termine com a linha de coautoria que o sistema indicar.

4. **Enviar**: `git push origin main`. O servidor puxa do `origin` (danielzt/WebRPG).

5. **Publicar**: `ssh castelo-lume-deploy`. A resposta é a saída do `git pull --ff-only` no servidor; precisa ser `Fast-forward` ou `Already up to date.`. Detalhes em `docs/deploy.md`.

6. **Conferir em produção**
   - `curl -s https://verticegames.com/webrpg/api/ola` responde `{"ola":"Castelo Lume",...}`.
   - `curl -sI https://verticegames.com/webrpg/data/` continua 404 (o banco fora da web).
   - Busque com `curl` um arquivo que mudou e confira que a versão nova está sendo servida.
   - Se `deploy/apache.conf` mudou, avise que é preciso repetir o passo 3 de `docs/deploy.md` como root no servidor (esta skill não reinicia o Apache).

7. **Relatar**: hash do commit, o que subiu e o resultado da conferência.
