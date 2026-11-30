/** Cruzamento férias ↔ capacidade de produção (in-app). */

export type FuncionarioFerias = {
  id: string;
  nome: string;
  setor: string;
  feriasIni: Date | null;
  feriasFim: Date | null;
};

export function emFerias(f: FuncionarioFerias, em: Date = new Date()): boolean {
  if (!f.feriasIni || !f.feriasFim) return false;
  const t = em.getTime();
  return t >= f.feriasIni.getTime() && t <= f.feriasFim.getTime();
}

export function funcionariosEmFerias(list: FuncionarioFerias[], em: Date = new Date()) {
  return list.filter((f) => emFerias(f, em));
}

/** Capacidade relativa do setor Produção (1 = normal). */
export function capacidadeProducao(
  funcionarios: FuncionarioFerias[],
  em: Date = new Date(),
): { total: number; afastados: number; capacidade: number; nomesAfastados: string[] } {
  const producao = funcionarios.filter((f) =>
    /produ/i.test(f.setor) || /corte|fábrica|fabrica|chão|chao/i.test(f.setor),
  );
  const base = producao.length || funcionarios.length;
  const afastados = funcionariosEmFerias(producao.length ? producao : funcionarios, em);
  const ativos = Math.max(0, base - afastados.length);
  const capacidade = base === 0 ? 1 : Math.round((ativos / base) * 1000) / 1000;
  return {
    total: base,
    afastados: afastados.length,
    capacidade,
    nomesAfastados: afastados.map((f) => f.nome),
  };
}

/** Bloqueia apontamento se o operador (PIN) está de férias. */
export function bloquearApontamentoPorFerias(
  operador: FuncionarioFerias | null | undefined,
  em: Date = new Date(),
): { bloqueado: boolean; motivo?: string } {
  if (!operador) return { bloqueado: false };
  if (emFerias(operador, em)) {
    return {
      bloqueado: true,
      motivo: `${operador.nome} está em férias até ${operador.feriasFim?.toLocaleDateString("pt-BR")}.`,
    };
  }
  return { bloqueado: false };
}
