import type { Status } from "./config";

export type Servico = {
  id: string;
  nome: string;
  preco: number;
  dias_retorno: number | null;
  garantia_meses: number | null;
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
  responsavel_id?: string | null;
  desconto?: number;
  orcamento_id?: string | null;
  updated_at: string;
  veiculos?: Veiculo & { clientes: Cliente };
};

export const OS_SELECT =
  "*, veiculos(id, cliente_id, placa, modelo, cor, clientes(id, nome, telefone_whatsapp))";

export type Forma = "pix" | "cartao_credito" | "cartao_debito" | "dinheiro" | "outro";

export type Lancamento = {
  id: string;
  data: string;
  tipo: "entrada" | "saida";
  categoria: string;
  descricao: string | null;
  valor: number;
  forma: Forma | null;
  os_id: string | null;
  created_at: string;
};

export type Funcionario = { id: string; nome: string; telefone: string | null; funcao: string | null; comissao_pct: number; ativo: boolean };

export type Produto = { id: string; nome: string; unidade: string; quantidade: number; minimo: number; custo: number | null; ativo: boolean };

export type Orcamento = {
  id: string;
  numero: number;
  cliente_nome: string;
  telefone_whatsapp: string;
  placa: string | null;
  modelo: string | null;
  cor: string | null;
  itens: ServicoItem[];
  desconto: number;
  total: number;
  validade: string;
  observacoes: string | null;
  status: "rascunho" | "enviado" | "aprovado" | "recusado" | "convertido";
  aprovado_em: string | null;
  os_id: string | null;
  created_at: string;
};

export type Config = {
  nome_loja: string;
  cidade: string;
  whatsapp_loja: string | null;
  endereco: string | null;
  pix_chave: string | null;
  pix_nome: string | null;
  pix_cidade: string | null;
  google_review_url: string | null;
  capacidade_dia: number;
};
