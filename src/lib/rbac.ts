export const PERFIS = [
  "ADMIN",
  "GERENTE_COMERCIAL",
  "VENDEDOR",
  "PROJETISTA",
  "GERENTE_PRODUCAO",
  "OPERADOR",
  "INSTALADOR",
  "FINANCEIRO",
  "RH",
  "JURIDICO",
  "CLIENTE",
] as const;

export type Perfil = (typeof PERFIS)[number];

export const PERFIL_LABEL: Record<Perfil, string> = {
  ADMIN: "Administrador",
  GERENTE_COMERCIAL: "Gerente comercial",
  VENDEDOR: "Vendedor",
  PROJETISTA: "Projetista / Medidor",
  GERENTE_PRODUCAO: "Gerente de produção",
  OPERADOR: "Operador",
  INSTALADOR: "Instalador",
  FINANCEIRO: "Financeiro",
  RH: "RH",
  JURIDICO: "Jurídico",
  CLIENTE: "Cliente (portal)",
};

/** Módulos do shell ERP */
export type Modulo =
  | "dashboard"
  | "kanban"
  | "crm"
  | "orcamentos"
  | "pedidos"
  | "medicao"
  | "projetos"
  | "estoque"
  | "compras"
  | "producao"
  | "plano-corte"
  | "logistica"
  | "financeiro"
  | "fiscal"
  | "rh"
  | "juridico"
  | "pos-venda"
  | "portal"
  | "metas"
  | "config"
  | "chao-fabrica"
  | "tv";

const ALL: Modulo[] = [
  "dashboard",
  "kanban",
  "crm",
  "orcamentos",
  "pedidos",
  "medicao",
  "projetos",
  "estoque",
  "compras",
  "producao",
  "plano-corte",
  "logistica",
  "financeiro",
  "fiscal",
  "rh",
  "juridico",
  "pos-venda",
  "portal",
  "metas",
  "config",
  "chao-fabrica",
  "tv",
];

const MODULES_BY_PERFIL: Record<Perfil, Modulo[]> = {
  ADMIN: ALL,
  GERENTE_COMERCIAL: [
    "dashboard",
    "kanban",
    "crm",
    "orcamentos",
    "pedidos",
    "metas",
    "estoque",
    "projetos",
    "pos-venda",
  ],
  VENDEDOR: [
    "dashboard",
    "kanban",
    "crm",
    "orcamentos",
    "pedidos",
    "estoque",
    "projetos",
    "medicao",
  ],
  PROJETISTA: ["dashboard", "kanban", "medicao", "projetos", "pedidos", "plano-corte"],
  GERENTE_PRODUCAO: [
    "dashboard",
    "kanban",
    "producao",
    "estoque",
    "plano-corte",
    "compras",
    "chao-fabrica",
    "tv",
  ],
  OPERADOR: ["chao-fabrica", "producao"],
  INSTALADOR: ["logistica", "portal"],
  FINANCEIRO: ["dashboard", "financeiro", "fiscal", "pedidos", "compras", "metas"],
  RH: ["dashboard", "rh"],
  JURIDICO: ["dashboard", "juridico", "pedidos", "crm"],
  CLIENTE: ["portal"],
};

export function canAccess(perfil: string, modulo: Modulo): boolean {
  const list = MODULES_BY_PERFIL[perfil as Perfil];
  if (!list) return false;
  return list.includes(modulo);
}

export function canSeeMargins(perfil: string): boolean {
  return ["ADMIN", "GERENTE_COMERCIAL", "FINANCEIRO", "VENDEDOR"].includes(perfil);
}

export function canSeeFinance(perfil: string): boolean {
  return ["ADMIN", "GERENTE_COMERCIAL", "FINANCEIRO"].includes(perfil);
}

export function canSeeRh(perfil: string): boolean {
  return ["ADMIN", "RH"].includes(perfil);
}

export const NAV_ITEMS: { href: string; label: string; modulo: Modulo }[] = [
  { href: "/auth/app", label: "Visão geral", modulo: "dashboard" },
  { href: "/auth/app/kanban", label: "Kanban mestre", modulo: "kanban" },
  { href: "/auth/app/crm", label: "CRM / Leads", modulo: "crm" },
  { href: "/auth/app/orcamentos", label: "Orçamentos", modulo: "orcamentos" },
  { href: "/auth/app/pedidos", label: "Pedidos", modulo: "pedidos" },
  { href: "/auth/app/medicao", label: "Medição", modulo: "medicao" },
  { href: "/auth/app/projetos", label: "Projetos", modulo: "projetos" },
  { href: "/auth/app/estoque", label: "Estoque", modulo: "estoque" },
  { href: "/auth/app/compras", label: "Compras", modulo: "compras" },
  { href: "/auth/app/producao", label: "Produção", modulo: "producao" },
  { href: "/auth/app/plano-corte", label: "Plano de corte", modulo: "plano-corte" },
  { href: "/auth/app/chao-fabrica", label: "Chão de fábrica", modulo: "chao-fabrica" },
  { href: "/auth/app/logistica", label: "Logística", modulo: "logistica" },
  { href: "/auth/app/financeiro", label: "Financeiro", modulo: "financeiro" },
  { href: "/auth/app/fiscal", label: "Fiscal", modulo: "fiscal" },
  { href: "/auth/app/rh", label: "RH", modulo: "rh" },
  { href: "/auth/app/juridico", label: "Jurídico", modulo: "juridico" },
  { href: "/auth/app/pos-venda", label: "Pós-venda", modulo: "pos-venda" },
  { href: "/auth/app/portal", label: "Portal cliente", modulo: "portal" },
  { href: "/auth/app/metas", label: "Metas / garantia", modulo: "metas" },
  { href: "/auth/app/tv", label: "Monitores TV", modulo: "tv" },
  { href: "/auth/app/config", label: "Configurações", modulo: "config" },
];
