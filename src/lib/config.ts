export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://cmextcfunsywulrazcwp.supabase.co";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_47mkrYu_D2LvOrl7OAEFiA_PY_qinnj";

export const SHOP = {
  nome: "Pit Stop Car Detailing",
  curto: "Pit Stop",
  cidade: "Ponte Nova",
};

export type Status = "agendado" | "vistoria" | "execucao" | "pronto" | "entregue" | "cancelado";

export const STAGES: { id: Status; titulo: string; curto: string; acao: string }[] = [
  { id: "agendado", titulo: "Agendado", curto: "Agendados", acao: "Fazer vistoria" },
  { id: "vistoria", titulo: "Vistoria / Entrada", curto: "Entrada", acao: "Iniciar serviço" },
  { id: "execucao", titulo: "Em execução", curto: "Execução", acao: "Marcar pronto" },
  { id: "pronto", titulo: "Pronto para entrega", curto: "Prontos", acao: "Entregar" },
];

export const NEXT_STATUS: Record<string, Status> = {
  agendado: "vistoria",
  vistoria: "execucao",
  execucao: "pronto",
  pronto: "entregue",
};

export const PERTENCES = [
  { id: "chave_reserva", label: "Chave reserva" },
  { id: "estepe", label: "Estepe" },
  { id: "macaco", label: "Macaco" },
  { id: "documentos", label: "Documentos" },
  { id: "objetos_pessoais", label: "Objetos pessoais" },
] as const;

export const LEGENDAS_FOTO = ["Frente", "Traseira", "Lateral esq.", "Lateral dir.", "Teto", "Interior", "Rodas", "Avaria"];

export const DIAS_RETORNO = [0, 30, 90, 180];

export const FORMAS: { id: "pix" | "cartao_credito" | "cartao_debito" | "dinheiro" | "outro"; label: string }[] = [
  { id: "pix", label: "Pix" },
  { id: "cartao_credito", label: "Crédito" },
  { id: "cartao_debito", label: "Débito" },
  { id: "dinheiro", label: "Dinheiro" },
  { id: "outro", label: "Outro" },
];
export const formaLabel = (f?: string | null) => FORMAS.find((x) => x.id === f)?.label ?? "—";

export const CATEGORIAS_SAIDA = ["Produtos", "Aluguel", "Energia/água", "Salários", "Comissões", "Marketing", "Manutenção", "Impostos", "Outros"];
