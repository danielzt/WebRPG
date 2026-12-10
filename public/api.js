/** O número desta página aberta: vai junto com a chave do herói, para só um lugar jogar com ele de cada vez. */
export const SESSAO = Math.random().toString(36).slice(2) + Date.now().toString(36);

/** Erro do servidor vem com .status; falha de rede vem sem. */
export async function api(route, body) {
  const res = await fetch('api/' + route, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body.token ? { ...body, sessao: SESSAO } : body),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

export const errorText = (e) => (e.status ? e.message : 'Sem conexão. Tente de novo.');
