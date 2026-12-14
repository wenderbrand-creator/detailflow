import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chama uma função pública (RPC) do Supabase com a chave publicável. */
export async function rpcPublica<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as T | null;
}

export type Loja = {
  nome: string;
  cidade: string;
  whatsapp: string | null;
  endereco: string | null;
  pix_chave?: string | null;
  pix_nome?: string | null;
  pix_cidade?: string | null;
  google?: string | null;
};

export type OsPublica = {
  id: string;
  numero: number;
  status: string;
  servicos: { id: string; nome: string; preco: number }[];
  valor_total: number;
  desconto: number;
  pago: number;
  checklist_pertences: Record<string, boolean>;
  observacoes_avarias: string | null;
  assinatura_url: string | null;
  data_entrada: string;
  previsao_entrega: string | null;
  data_entrega: string | null;
  veiculo: { placa: string; modelo: string; cor: string | null };
  cliente_nome: string;
  fotos: { url: string; legenda: string | null; etapa: string }[];
  eventos: { status: string; em: string }[];
  tem_garantia: boolean;
  loja: Loja;
};
