import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ETAPAS = [
  { ordem: 1, nome: "Novo lead", codigo: "NOVO_LEAD", setor: "COMERCIAL", slaHoras: 0.25, cor: "#7fd08a" },
  { ordem: 2, nome: "Em atendimento", codigo: "ATENDIMENTO", setor: "COMERCIAL", slaHoras: 48, cor: "#9ed9a6" },
  { ordem: 3, nome: "Qualificado", codigo: "QUALIFICADO", setor: "COMERCIAL", slaHoras: 72, cor: "#bda77d" },
  { ordem: 4, nome: "Visita / chapa", codigo: "VISITA", setor: "COMERCIAL", slaHoras: 120, cor: "#bda77d" },
  { ordem: 5, nome: "Orçamento enviado", codigo: "ORCAMENTO", setor: "COMERCIAL", slaHoras: 120, cor: "#c4b08a" },
  { ordem: 6, nome: "Negociação", codigo: "NEGOCIACAO", setor: "COMERCIAL", slaHoras: 96, cor: "#d4a574" },
  { ordem: 7, nome: "Fechado: contrato", codigo: "FECHADO", setor: "COMERCIAL", slaHoras: 48, cor: "#e8c48a" },
  { ordem: 8, nome: "Medição técnica", codigo: "MEDICAO", setor: "TECNICO", slaHoras: 72, cor: "#8ab4d4" },
  { ordem: 9, nome: "Projeto executivo", codigo: "PROJETO", setor: "TECNICO", slaHoras: 48, cor: "#7aa2c4" },
  { ordem: 10, nome: "Conferência / aprovação", codigo: "APROVACAO", setor: "TECNICO", slaHoras: 72, cor: "#6a90b4" },
  { ordem: 11, nome: "Chapa e plano de corte", codigo: "PLANO_CORTE", setor: "PRODUCAO", slaHoras: 48, cor: "#c49a6c" },
  { ordem: 12, nome: "Separação", codigo: "SEPARACAO", setor: "PRODUCAO", slaHoras: 24, cor: "#b8885c" },
  { ordem: 13, nome: "Corte", codigo: "CORTE", setor: "PRODUCAO", slaHoras: 24, cor: "#a8784c" },
  { ordem: 14, nome: "Poliborda", codigo: "POLIBORDA", setor: "PRODUCAO", slaHoras: 24, cor: "#98683c" },
  { ordem: 15, nome: "Furos", codigo: "FUROS", setor: "PRODUCAO", slaHoras: 16, cor: "#88582c" },
  { ordem: 16, nome: "Meia esquadria", codigo: "MEIA_ESQUADRIA", setor: "PRODUCAO", slaHoras: 16, cor: "#78481c" },
  { ordem: 17, nome: "Montagem", codigo: "MONTAGEM", setor: "PRODUCAO", slaHoras: 24, cor: "#68380c" },
  { ordem: 18, nome: "Polimento", codigo: "POLIMENTO", setor: "PRODUCAO", slaHoras: 24, cor: "#58280c" },
  { ordem: 19, nome: "Expedição: bojo", codigo: "EXP_BOJO", setor: "LOGISTICA", slaHoras: 16, cor: "#6a8a9a" },
  { ordem: 20, nome: "Expedição: conferência", codigo: "EXP_CONF", setor: "LOGISTICA", slaHoras: 16, cor: "#5a7a8a" },
  { ordem: 21, nome: "Frete e entrega", codigo: "ENTREGA", setor: "LOGISTICA", slaHoras: 72, cor: "#4a6a7a" },
  { ordem: 22, nome: "Pós-venda", codigo: "POS_VENDA", setor: "POS", slaHoras: 168, cor: "#8a7a9a" },
  { ordem: 23, nome: "Concluído", codigo: "CONCLUIDO", setor: "POS", slaHoras: null, cor: "#7fd08a" },
  { ordem: 90, nome: "Perdido", codigo: "PERDIDO", setor: "COMERCIAL", slaHoras: null, cor: "#a66", lateral: true },
  { ordem: 91, nome: "Em espera", codigo: "ESPERA", setor: "COMERCIAL", slaHoras: null, cor: "#888", lateral: true },
  { ordem: 92, nome: "Assistência", codigo: "ASSISTENCIA", setor: "POS", slaHoras: null, cor: "#c66", lateral: true },
];

const USERS: { nome: string; email: string; perfil: string; senha: string }[] = [
  { nome: "Diretoria", email: "admin@rosibel.local", perfil: "ADMIN", senha: "admin123" },
  { nome: "Carla Gerente", email: "gerente@rosibel.local", perfil: "GERENTE_COMERCIAL", senha: "demo1234" },
  { nome: "Ana Vendedora", email: "vendedor@rosibel.local", perfil: "VENDEDOR", senha: "demo1234" },
  { nome: "Bruno Medidor", email: "projetista@rosibel.local", perfil: "PROJETISTA", senha: "demo1234" },
  { nome: "Paulo Produção", email: "producao@rosibel.local", perfil: "GERENTE_PRODUCAO", senha: "demo1234" },
  { nome: "José Operador", email: "operador@rosibel.local", perfil: "OPERADOR", senha: "demo1234" },
  { nome: "Marina Financeiro", email: "financeiro@rosibel.local", perfil: "FINANCEIRO", senha: "demo1234" },
  { nome: "Sofia RH", email: "rh@rosibel.local", perfil: "RH", senha: "demo1234" },
  { nome: "Leo Jurídico", email: "juridico@rosibel.local", perfil: "JURIDICO", senha: "demo1234" },
];

async function main() {
  await prisma.auditoria.deleteMany();
  await prisma.comissaoLancamento.deleteMany();
  await prisma.comissaoRegra.deleteMany();
  await prisma.apontamento.deleteMany();
  await prisma.opPeca.deleteMany();
  await prisma.ordemProducao.deleteMany();
  await prisma.projetoArquivo.deleteMany();
  await prisma.projeto.deleteMany();
  await prisma.entrega.deleteMany();
  await prisma.chamado.deleteMany();
  await prisma.tituloReceber.deleteMany();
  await prisma.tituloPagar.deleteMany();
  await prisma.pedidoItem.deleteMany();
  await prisma.pedido.deleteMany();
  await prisma.orcamentoPeca.deleteMany();
  await prisma.orcamento.deleteMany();
  await prisma.medicao.deleteMany();
  await prisma.atividade.deleteMany();
  await prisma.historicoEtapa.deleteMany();
  await prisma.negocio.deleteMany();
  await prisma.pontoRegistro.deleteMany();
  await prisma.epiEntrega.deleteMany();
  await prisma.funcionario.deleteMany();
  await prisma.consentimentoLgpd.deleteMany();
  await prisma.processoJuridico.deleteMany();
  await prisma.monitorTv.deleteMany();
  await prisma.centroCusto.deleteMany();
  await prisma.contratoGeral.deleteMany();
  await prisma.chapa.deleteMany();
  await prisma.retalho.deleteMany();
  await prisma.insumo.deleteMany();
  await prisma.material.deleteMany();
  await prisma.tabelaPreco.deleteMany();
  await prisma.fornecedor.deleteMany();
  await prisma.planoCorte.deleteMany();
  await prisma.motivoPerda.deleteMany();
  await prisma.etapaKanban.deleteMany();
  await prisma.contato.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.empresa.deleteMany();

  const empresa = await prisma.empresa.create({
    data: {
      nome: "Rosibel Pedras Ltda.",
      cnpj: "01.687.366/0001-43",
    },
  });

  for (const e of ETAPAS) {
    await prisma.etapaKanban.create({
      data: {
        empresaId: empresa.id,
        ordem: e.ordem,
        nome: e.nome,
        codigo: e.codigo,
        setor: e.setor,
        slaHoras: e.slaHoras,
        cor: e.cor,
        lateral: Boolean((e as { lateral?: boolean }).lateral),
        obrigatorios: JSON.stringify(
          e.codigo === "NOVO_LEAD"
            ? ["nome", "telefone", "origem"]
            : e.codigo === "QUALIFICADO"
              ? ["qualificado"]
              : e.codigo === "ORCAMENTO"
                ? ["orcamento"]
                : [],
        ),
      },
    });
  }

  const etapas = await prisma.etapaKanban.findMany({ where: { empresaId: empresa.id } });
  const byCode = Object.fromEntries(etapas.map((e) => [e.codigo, e]));

  const users: Record<string, string> = {};
  for (const u of USERS) {
    const hash = await bcrypt.hash(u.senha, 10);
    const created = await prisma.usuario.create({
      data: {
        empresaId: empresa.id,
        nome: u.nome,
        email: u.email,
        senhaHash: hash,
        perfil: u.perfil,
      },
    });
    users[u.perfil] = created.id;
  }

  for (const m of ["Preço alto", "Prazo incompatível", "Concorrência", "Obra cancelada", "Sem retorno"]) {
    await prisma.motivoPerda.create({ data: { empresaId: empresa.id, nome: m } });
  }

  const contatos = await Promise.all(
    [
      { nome: "Maria Souza", telefone: "31999881111", cidade: "Contagem", tipo: "CLIENTE_FINAL", documento: "123.456.789-00" },
      { nome: "Arq. Pedro Lima", telefone: "31988772222", cidade: "Belo Horizonte", tipo: "ARQUITETO", email: "pedro@arquitetura.com" },
      { nome: "Construtora Horizonte", telefone: "3133334444", cidade: "Betim", tipo: "CONSTRUTORA", documento: "12.345.678/0001-99" },
      { nome: "João Silva", telefone: "31977663333", cidade: "Contagem", tipo: "CLIENTE_FINAL" },
      { nome: "Casa Nova Empreendimentos", telefone: "3132221111", cidade: "BH", tipo: "CONSTRUTORA" },
      { nome: "Ana Paula Costa", telefone: "31966554433", cidade: "Ribeirão das Neves", tipo: "CLIENTE_FINAL" },
    ].map((c) =>
      prisma.contato.create({
        data: { empresaId: empresa.id, ...c },
      }),
    ),
  );

  const matGranito = await prisma.material.create({
    data: { empresaId: empresa.id, familia: "Granito", nome: "Preto São Gabriel", cor: "Preto", origem: "Brasil" },
  });
  const matQuartzo = await prisma.material.create({
    data: { empresaId: empresa.id, familia: "Quartzo", nome: "Branco Absolute", cor: "Branco", origem: "Importado" },
  });
  const matMarmore = await prisma.material.create({
    data: { empresaId: empresa.id, familia: "Mármore", nome: "Carrara", cor: "Branco", origem: "Itália" },
  });

  await prisma.tabelaPreco.createMany({
    data: [
      { empresaId: empresa.id, materialId: matGranito.id, nome: "Preto São Gabriel polido", acabamento: "Polido", espessuraMm: 20, precoM2: 480, precoLinear: 85 },
      { empresaId: empresa.id, materialId: matQuartzo.id, nome: "Branco Absolute", acabamento: "Polido", espessuraMm: 20, precoM2: 890, precoLinear: 120 },
      { empresaId: empresa.id, materialId: matMarmore.id, nome: "Carrara", acabamento: "Polido", espessuraMm: 20, precoM2: 720, precoLinear: 110 },
    ],
  });

  await prisma.chapa.createMany({
    data: [
      { empresaId: empresa.id, materialId: matGranito.id, lote: "L-2411", numero: "SG-001", larguraCm: 180, comprimentoCm: 290, espessuraMm: 20, acabamento: "Polido", custo: 2100, status: "DISPONIVEL", localizacao: "Cavalete A1" },
      { empresaId: empresa.id, materialId: matGranito.id, lote: "L-2411", numero: "SG-002", larguraCm: 180, comprimentoCm: 300, espessuraMm: 20, acabamento: "Polido", custo: 2200, status: "RESERVADA", localizacao: "Cavalete A2" },
      { empresaId: empresa.id, materialId: matQuartzo.id, lote: "L-2410", numero: "BA-014", larguraCm: 160, comprimentoCm: 320, espessuraMm: 20, acabamento: "Polido", custo: 4500, status: "DISPONIVEL", localizacao: "Cavalete B1" },
      { empresaId: empresa.id, materialId: matMarmore.id, lote: "L-2409", numero: "CR-003", larguraCm: 150, comprimentoCm: 280, espessuraMm: 20, acabamento: "Polido", custo: 3800, status: "DISPONIVEL", localizacao: "Cavalete C1" },
    ],
  });

  await prisma.retalho.create({
    data: {
      empresaId: empresa.id,
      materialId: matGranito.id,
      larguraCm: 45,
      comprimentoCm: 120,
      espessuraMm: 20,
      status: "DISPONIVEL",
    },
  });

  await prisma.insumo.createMany({
    data: [
      { empresaId: empresa.id, nome: "Cuba inox 50x40", unidade: "UN", estoque: 12, minimo: 4, custoUnit: 280 },
      { empresaId: empresa.id, nome: "Cola epoxy", unidade: "KG", estoque: 8, minimo: 3, custoUnit: 95 },
      { empresaId: empresa.id, nome: "Disco diamantado 350mm", unidade: "UN", estoque: 6, minimo: 2, custoUnit: 420 },
      { empresaId: empresa.id, nome: "Impermeabilizante", unidade: "L", estoque: 15, minimo: 5, custoUnit: 48 },
    ],
  });

  await prisma.fornecedor.createMany({
    data: [
      { empresaId: empresa.id, nome: "Pedras Minas Distribuidora", telefone: "3133335555", prazoDias: 10 },
      { empresaId: empresa.id, nome: "Quartzo Import BR", email: "compras@quartzo.br", prazoDias: 21 },
    ],
  });

  const seedNegocios = [
    { titulo: "Bancada cozinha Maria", contato: 0, etapa: "NOVO_LEAD", origem: "Site", material: "Granito Preto São Gabriel", tipoPeca: "Bancada", valor: 0, resp: "VENDEDOR" },
    { titulo: "Pia lavabo Arq. Pedro", contato: 1, etapa: "ATENDIMENTO", origem: "Indicação", material: "Mármore Carrara", tipoPeca: "Lavatório", valor: 3200, resp: "VENDEDOR" },
    { titulo: "Área gourmet Horizonte", contato: 2, etapa: "QUALIFICADO", origem: "Google Ads", material: "Quartzo Branco Absolute", tipoPeca: "Bancada L", valor: 18500, resp: "GERENTE_COMERCIAL", qualificado: true },
    { titulo: "Soleiras João Silva", contato: 3, etapa: "VISITA", origem: "Balcão", material: "Granito", tipoPeca: "Soleiras", valor: 1800, resp: "VENDEDOR" },
    { titulo: "Ilha + bancada Ana", contato: 5, etapa: "ORCAMENTO", origem: "ORKAI WhatsApp", material: "Quartzo", tipoPeca: "Ilha", valor: 12400, resp: "VENDEDOR" },
    { titulo: "Escada Casa Nova", contato: 4, etapa: "NEGOCIACAO", origem: "Meta Ads", material: "Granito", tipoPeca: "Degraus", valor: 22000, resp: "GERENTE_COMERCIAL" },
    { titulo: "Bancada banheiro Maria", contato: 0, etapa: "FECHADO", origem: "Site", material: "Mármore", tipoPeca: "Bancada", valor: 5600, resp: "VENDEDOR" },
    { titulo: "Cozinha completa Pedro", contato: 1, etapa: "MEDICAO", origem: "Indicação", material: "Quartzo", tipoPeca: "Bancada U", valor: 27800, resp: "VENDEDOR" },
    { titulo: "Lavatório suite Horizonte", contato: 2, etapa: "PROJETO", origem: "Google Ads", material: "Mármore", tipoPeca: "Lavatório", valor: 4100, resp: "VENDEDOR" },
    { titulo: "Gourmet João", contato: 3, etapa: "CORTE", origem: "Telefone", material: "Granito Preto São Gabriel", tipoPeca: "Bancada", valor: 8900, resp: "VENDEDOR" },
    { titulo: "Pia serviço Ana", contato: 5, etapa: "POLIMENTO", origem: "ORKAI WhatsApp", material: "Granito", tipoPeca: "Pia", valor: 2400, resp: "VENDEDOR" },
    { titulo: "Bancada entrega Casa Nova", contato: 4, etapa: "ENTREGA", origem: "Indicação", material: "Quartzo", tipoPeca: "Bancada", valor: 15200, resp: "VENDEDOR" },
  ];

  const negociosCriados = [];
  for (const n of seedNegocios) {
    const etapa = byCode[n.etapa];
    const negocio = await prisma.negocio.create({
      data: {
        empresaId: empresa.id,
        contatoId: contatos[n.contato].id,
        responsavelId: users[n.resp],
        etapaId: etapa.id,
        titulo: n.titulo,
        tipoPeca: n.tipoPeca,
        material: n.material,
        valor: n.valor,
        origem: n.origem,
        cidade: contatos[n.contato].cidade,
        perfilCliente: contatos[n.contato].tipo,
        qualificado: Boolean((n as { qualificado?: boolean }).qualificado),
        dataPrometida: new Date(Date.now() + 14 * 86400000),
        etapaEntradaEm: new Date(Date.now() - Math.random() * 5 * 86400000),
      },
    });
    await prisma.historicoEtapa.create({
      data: {
        negocioId: negocio.id,
        paraEtapaId: etapa.id,
        usuarioId: users.ADMIN,
        observacao: "Criação (seed)",
      },
    });
    negociosCriados.push(negocio);
  }

  await prisma.comissaoRegra.createMany({
    data: [
      { empresaId: empresa.id, nome: "Vendedor sobre recebimento", base: "RECEBIMENTO", percentual: 3, tipo: "VENDEDOR" },
      { empresaId: empresa.id, nome: "Arquiteto parceiro", base: "RECEBIMENTO", percentual: 2, tipo: "ARQUITETO" },
      { empresaId: empresa.id, nome: "Retalho premium", base: "VENDA", percentual: 5, tipo: "RETALHO" },
    ],
  });

  // ORC aceito ↔ PED-001 (Maria) — consistente
  const orcAceito = await prisma.orcamento.create({
    data: {
      empresaId: empresa.id,
      negocioId: negociosCriados[6].id,
      autorId: users.VENDEDOR,
      numero: "ORC-2026-001",
      versao: 1,
      status: "ACEITO",
      tokenPublico: "demo-orc-maria-aceito",
      aceitoEm: new Date(Date.now() - 5 * 86400000),
      aceitoNome: "Maria Silva",
      validadeAte: new Date(Date.now() + 10 * 86400000),
      frete: 200,
      instalacao: 400,
      descontoPct: 0,
      subtotal: 5000,
      total: 5600,
      condicoesPag: "50% sinal + 50% na entrega",
      pecas: {
        create: [
          {
            ambiente: "Banheiro",
            tipoPeca: "Bancada",
            material: "Carrara",
            acabamento: "Polido",
            comprimentoCm: 180,
            larguraCm: 60,
            areaM2: 1.8,
            linearBordaM: 4.8,
            precoM2: 1200,
            precoLinear: 90,
            total: 5000,
          },
        ],
      },
    },
  });

  // ORC enviado para demo de aceite público (/o/demo-orc-ilha-ana)
  await prisma.orcamento.create({
    data: {
      empresaId: empresa.id,
      negocioId: negociosCriados[4].id,
      autorId: users.VENDEDOR,
      numero: "ORC-2026-002",
      versao: 1,
      status: "ENVIADO",
      tokenPublico: "demo-orc-ilha-ana",
      validadeAte: new Date(Date.now() + 10 * 86400000),
      frete: 350,
      instalacao: 600,
      descontoPct: 0,
      subtotal: 11450,
      total: 12400,
      condicoesPag: "50% sinal + 50% na entrega",
      pecas: {
        create: [
          {
            ambiente: "Cozinha",
            tipoPeca: "Ilha",
            material: "Quartzo Branco Absolute",
            acabamento: "Polido",
            comprimentoCm: 220,
            larguraCm: 100,
            areaM2: 2.42,
            linearBordaM: 6.4,
            linearSaiaM: 2.2,
            linearFrontaoM: 0,
            qtdRecortes: 1,
            qtdCubas: 0,
            precoM2: 890,
            precoLinear: 120,
            precoRecorte: 180,
            precoCuba: 0,
            total: 11450,
          },
        ],
      },
    },
  });

  const pedFechado = await prisma.pedido.create({
    data: {
      empresaId: empresa.id,
      negocioId: negociosCriados[6].id,
      orcamentoId: orcAceito.id,
      numero: "PED-2026-001",
      status: "EM_PRODUCAO",
      valorTotal: 5600,
      sinalPago: 2800,
      contratoAssinado: true,
      tokenPortal: "demo-portal-maria",
      dataPrometida: new Date(Date.now() + 10 * 86400000),
      enderecoInst: "Av. Coronel Benjamim Guimarães, Contagem",
      itens: {
        create: [
          {
            descricao: "Banheiro · Bancada",
            material: "Carrara",
            areaM2: 1.8,
            valor: 5600,
            comprimentoCm: 180,
            larguraCm: 60,
          },
        ],
      },
    },
  });

  const pedProducao = await prisma.pedido.create({
    data: {
      empresaId: empresa.id,
      negocioId: negociosCriados[9].id,
      numero: "PED-2026-002",
      status: "EM_PRODUCAO",
      valorTotal: 8900,
      sinalPago: 8900,
      contratoAssinado: true,
      tokenPortal: "demo-portal-joao",
      dataPrometida: new Date(Date.now() + 5 * 86400000),
      itens: {
        create: [
          {
            descricao: "Bancada gourmet granito",
            material: "Preto São Gabriel",
            areaM2: 3.2,
            valor: 8900,
            comprimentoCm: 280,
            larguraCm: 65,
          },
        ],
      },
    },
  });

  await prisma.medicao.create({
    data: {
      empresaId: empresa.id,
      negocioId: negociosCriados[7].id,
      agendadaPara: new Date(Date.now() + 86400000),
      status: "AGENDADA",
      medidasJson: JSON.stringify({ pecas: [{ nome: "Bancada U", comp: 320, larg: 65, obs: "Parede fora de esquadro 8mm" }] }),
      checklistJson: JSON.stringify({ armarios: true, hidraulica: false, acessoOk: true }),
      observacoes: "Confirmar ponto de cooktop na medição",
    },
  });

  const op = await prisma.ordemProducao.create({
    data: {
      empresaId: empresa.id,
      pedidoId: pedProducao.id,
      numero: "OP-2026-002",
      status: "EM_ANDAMENTO",
      prioridade: 20,
      pecas: {
        create: [
          {
            descricao: "Bancada principal",
            material: "Preto São Gabriel",
            comprimentoCm: 280,
            larguraCm: 65,
            etapaAtual: "CORTE",
            status: "EM_ANDAMENTO",
            temBorda: true,
            temFuros: true,
            tem45: false,
            temMontagem: true,
          },
          {
            descricao: "Frontão",
            material: "Preto São Gabriel",
            comprimentoCm: 280,
            larguraCm: 12,
            etapaAtual: "SEPARACAO",
            status: "PENDENTE",
            temBorda: true,
            temFuros: false,
            tem45: false,
            temMontagem: false,
          },
        ],
      },
    },
  });

  const pecas = await prisma.opPeca.findMany({ where: { opId: op.id } });
  await prisma.apontamento.create({
    data: {
      opPecaId: pecas[0].id,
      usuarioId: users.OPERADOR,
      etapa: "CORTE",
      acao: "INICIAR",
    },
  });

  await prisma.projeto.create({
    data: {
      empresaId: empresa.id,
      pedidoId: pedFechado.id,
      nome: "Projeto banheiro Maria v1",
      versao: 1,
      status: "CONFERENCIA",
      arquivos: {
        create: [
          { nome: "bancada.dxf", tipo: "DXF", caminho: "/uploads/projetos/demo-bancada.dxf", tamanho: 2048 },
          { nome: "vista.png", tipo: "IMG", caminho: "/uploads/projetos/demo-vista.png", tamanho: 1024 },
        ],
      },
    },
  });
  await prisma.projeto.create({
    data: {
      empresaId: empresa.id,
      pedidoId: pedFechado.id,
      nome: "Projeto banheiro Maria v2",
      versao: 2,
      status: "APROVADO",
      arquivos: {
        create: [
          { nome: "bancada.dxf", tipo: "DXF", caminho: "/uploads/projetos/demo-bancada-v2.dxf", tamanho: 2400 },
          { nome: "vista.png", tipo: "IMG", caminho: "/uploads/projetos/demo-vista.png", tamanho: 1024 },
          { nome: "montagem.glb", tipo: "GLB", caminho: "/uploads/projetos/demo-montagem.glb", tamanho: 4096 },
        ],
      },
    },
  });

  await prisma.tituloReceber.createMany({
    data: [
      { empresaId: empresa.id, pedidoId: pedFechado.id, descricao: "Sinal PED-2026-001", valor: 2800, vencimento: new Date(), status: "PAGO", pagoEm: new Date(), formaPagto: "PIX" },
      { empresaId: empresa.id, pedidoId: pedFechado.id, descricao: "Saldo PED-2026-001", valor: 2800, vencimento: new Date(Date.now() + 10 * 86400000), status: "ABERTO" },
      { empresaId: empresa.id, pedidoId: pedProducao.id, descricao: "Total PED-2026-002", valor: 8900, vencimento: new Date(Date.now() - 2 * 86400000), status: "PAGO", pagoEm: new Date(Date.now() - 2 * 86400000), formaPagto: "PIX" },
    ],
  });

  await prisma.tituloPagar.createMany({
    data: [
      { empresaId: empresa.id, descricao: "Chapa SG lote L-2411", valor: 4300, vencimento: new Date(Date.now() + 7 * 86400000), status: "ABERTO", categoria: "Compras" },
      { empresaId: empresa.id, descricao: "Energia fábrica", valor: 2100, vencimento: new Date(Date.now() + 3 * 86400000), status: "ABERTO", categoria: "Despesas" },
    ],
  });

  const funcs = await Promise.all(
    [
      {
        nome: "José Operador",
        cargo: "Operador de corte",
        setor: "Produção",
        salario: 2800,
        pin: "1234",
        asoValidade: new Date("2027-03-01"),
        // Em férias “agora” no seed para demo do bloqueio quiosque/capacidade
        feriasIni: new Date(Date.now() - 2 * 86400000),
        feriasFim: new Date(Date.now() + 12 * 86400000),
        bonusOnus: 150,
      },
      {
        nome: "Bruno Medidor",
        cargo: "Medidor / Projetista",
        setor: "Técnico",
        salario: 3500,
        pin: "5678",
        asoValidade: new Date("2027-06-15"),
      },
      { nome: "Ana Vendedora", cargo: "Vendedora", setor: "Comercial", salario: 2500 },
    ].map((f) =>
      prisma.funcionario.create({
        data: { empresaId: empresa.id, ...f, admissao: new Date("2023-01-15") },
      }),
    ),
  );

  await prisma.epiEntrega.create({
    data: {
      funcionarioId: funcs[0].id,
      item: "Respirador PFF2",
      validadeAte: new Date(Date.now() + 60 * 86400000),
      assinado: true,
    },
  });

  await prisma.pontoRegistro.createMany({
    data: [
      {
        empresaId: empresa.id,
        funcionarioId: funcs[0].id,
        tipo: "ENTRADA",
        registradoEm: new Date(Date.now() - 4 * 3600000),
        origem: "APP",
      },
      {
        empresaId: empresa.id,
        funcionarioId: funcs[0].id,
        tipo: "INTERVALO_INICIO",
        registradoEm: new Date(Date.now() - 1 * 3600000),
        origem: "APP",
      },
      {
        empresaId: empresa.id,
        funcionarioId: funcs[1].id,
        tipo: "ENTRADA",
        registradoEm: new Date(Date.now() - 3 * 3600000),
        origem: "APP",
      },
    ],
  });

  await prisma.consentimentoLgpd.createMany({
    data: [
      {
        empresaId: empresa.id,
        titularNome: "Maria Souza",
        titularDoc: "123.456.789-00",
        finalidade: "Comunicação comercial / orçamento",
        baseLegal: "CONSENTIMENTO",
        status: "ATIVO",
      },
      {
        empresaId: empresa.id,
        titularNome: "João Silva",
        finalidade: "Portal do cliente e acompanhamento de pedido",
        baseLegal: "EXECUCAO_CONTRATO",
        status: "ATIVO",
      },
    ],
  });

  await prisma.monitorTv.create({
    data: {
      empresaId: empresa.id,
      nome: "TV Fábrica",
      token: "demo-tv-fabrica",
      telasJson: JSON.stringify(["operacao", "producao", "metas"]),
      segundosPorTela: 10,
      ocultarFinanceiro: true,
      ativo: true,
    },
  });

  await prisma.centroCusto.createMany({
    data: [
      { empresaId: empresa.id, codigo: "1.1", nome: "Vendas de pedras", tipo: "RECEITA" },
      { empresaId: empresa.id, codigo: "3.1", nome: "Chapas e insumos", tipo: "CUSTO" },
      { empresaId: empresa.id, codigo: "4.1", nome: "Folha fábrica", tipo: "DESPESA" },
    ],
  });

  await prisma.processoJuridico.create({
    data: {
      empresaId: empresa.id,
      titulo: "Cobrança PED-2026-001 (demo)",
      numero: "0001234-56.2026.8.13.0024",
      polo: "AUTOR",
      contraparte: "Cliente inadimplente demo",
      valorCausa: 2800,
      prazoProximo: new Date(Date.now() + 20 * 86400000),
      status: "ATIVO",
    },
  });

  await prisma.contratoGeral.createMany({
    data: [
      {
        empresaId: empresa.id,
        tipo: "MAQUINA_VENDAS",
        titulo: "Contrato Máquina de Vendas — Lead Academy Pay x Rosibel",
        partes: "Lead Academy Pay / Rosibel Pedras Ltda.",
        vigenciaIni: new Date("2026-11-20"),
        vigenciaFim: new Date("2027-02-20"),
        valor: 0,
        status: "ATIVO",
        observacoes: "Meta faturamento R$ 150.000 / 30 contatos qualificados/mês",
      },
      {
        empresaId: empresa.id,
        tipo: "VENDA",
        titulo: "Contrato venda PED-2026-001",
        partes: "Rosibel / Maria Souza",
        valor: 5600,
        status: "ASSINADO",
      },
    ],
  });

  await prisma.entrega.create({
    data: {
      empresaId: empresa.id,
      pedidoId: pedProducao.id,
      dataAgendada: new Date(Date.now() + 5 * 86400000),
      valorFrete: 280,
      freteiro: "Freteiro Carlão",
      status: "AGENDADA",
    },
  });

  await prisma.chamado.create({
    data: {
      empresaId: empresa.id,
      pedidoId: pedFechado.id,
      titulo: "Ajuste impermeabilização",
      classificacao: "GARANTIA",
      status: "ABERTO",
      descricao: "Cliente solicitou reforço de impermeabilização na junta.",
    },
  });

  await prisma.planoCorte.create({
    data: {
      empresaId: empresa.id,
      nome: "Plano OP-2026-002 granito",
      status: "RASCUNHO",
      aproveitamento: 78.5,
      dadosJson: JSON.stringify({
        chapa: { w: 290, h: 180 },
        grainAxis: "x",
        defects: [{ x: 250, y: 140, w: 30, h: 25 }],
        pecas: [
          { id: "1", x: 10, y: 10, w: 280, h: 65, rot: 0, label: "Bancada" },
          { id: "2", x: 10, y: 85, w: 280, h: 12, rot: 0, label: "Frontão" },
        ],
      }),
    },
  });

  console.log("Seed OK");
  console.log("Logins demo:");
  for (const u of USERS) console.log(`  ${u.email} / ${u.senha} (${u.perfil})`);
  console.log("Links públicos demo:");
  console.log("  Orçamento: /o/demo-orc-ilha-ana");
  console.log("  Portal:    /p/demo-portal-maria");
  console.log("  TV:        /tv/demo-tv-fabrica");
  console.log("  PIN quiosque: 1234 (José) / 5678 (Bruno)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
