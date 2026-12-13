// Arena dos Desafios (ala 1000): as contas do lado do aparelho. As ondas são montadas no servidor (src/Arena.php);
// a luta fica em combate.js e a tela do organizador em balcao.js.
import { vistoGuardiao, vistoMonstro } from './livros.js';

export const ARENA = 1000;

/** Quem dá para desafiar: o que o Livro dos Monstros mostra (a mesma regra de Arena::disponiveis no servidor). */
export function desafiaveis(T, L) {
  return {
    monstros: Object.keys(T.monstros).filter((t) => T.monstros[t].velocidade && vistoMonstro(T, L, t)),
    chefes: Object.keys(T.guardioes).filter((g) => vistoGuardiao(L, g)),
  };
}

/** A ficha de um chefe de arena: o desenho e o nome do Guardião, com luta simples (os números são os de tabelas.arena.chefe). */
export function defChefe(T, nome) {
  const { xp, ouro, velocidade, alcance, aviso, recarga, raio, vida, dano } = T.arena.chefe;
  return { nome: T.guardioes[nome].nome, artigo: T.guardioes[nome].artigo, vida, dano, xp, ouro, velocidade, alcance, aviso, recarga, raio, comportamento: 'corpo' };
}
