import type { Status } from "./config";

export type Servico = {
  id: string;
  nome: string;
  preco: number;
  dias_retorno: number | null;
  ativo: boolean;
  ordem: number;
};

export type ServicoItem = { id: string; nome: string; preco: number };

export type Cliente = { id: string; nome: string; telefone_whatsapp: string };

export type Veiculo = {
  id: string;
  cliente_id: string;
  placa: string;
  modelo: string;
  cor: string | null;
  clientes?: Cliente;
};

export type OrdemServico = {
  id: string;
  numero: number;
  veiculo_id: string;
  servicos_lista: ServicoItem[];
  valor_total: number;
  status: Status;
  checklist_pertences: Record<string, boolean>;
  observacoes_avarias: string | null;
  assinatura_url: string | null;
  data_entrada: string;
  previsao_entrega: string | null;
  data_entrega: string | null;
  dias_retorno_manutencao: number | null;
  retorno_contatado_em: string | null;
  updated_at: string;
  veiculos?: Veiculo & { clientes: Cliente };
};

export const OS_SELECT =
  "*, veiculos(id, cliente_id, placa, modelo, cor, clientes(id, nome, telefone_whatsapp))";
