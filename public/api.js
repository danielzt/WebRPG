/** Erro do servidor vem com .status; falha de rede vem sem. */
export async function api(route, body) {
  const res = await fetch('api/' + route, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

export const errorText = (e) => (e.status ? e.message : 'Sem conexão. Tente de novo.');
