# Integrações governamentais (stubs)

O ERP expõe **contratos e rascunhos locais**. Nenhuma transmissão ao governo ocorre sem certificado e API externa.

| Stub | UI | API local | TODO externo |
|---|---|---|---|
| SPED (rascunho) | `/auth/app/fiscal/sped` | `GET /api/gov/sped` | PVA + certificado |
| NF-e / NFS-e | Fiscal (fila) | — (botão desabilitado) | Focus/eNotas/PlugNotas |
| eSocial | `/auth/app/rh/esocial` | `GET /api/gov/esocial` | Transmissão gov.br |
| PJe | `/auth/app/juridico/pje` | `GET /api/gov/pje` | MNI / tribunal |

Código: `src/lib/integracoes-gov.ts` · painel: `GovStubPanel`.
