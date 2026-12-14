import { SHOP } from "./config";
import { brl, displayPlaca, firstName, fmtDateTime, relativeDay } from "./format";
import type { OrdemServico } from "./types";

export const publicOsUrl = (id: string, origin?: string) =>
  `${origin ?? (typeof window !== "undefined" ? window.location.origin : "")}/os/${id}`;

const carro = (os: OrdemServico) => {
  const v = os.veiculos;
  return v ? `${v.modelo} (${displayPlaca(v.placa)})` : "seu carro";
};

const servicosTexto = (os: OrdemServico) => os.servicos_lista.map((s) => s.nome).join(", ");

/** Mensagem pronta de acordo com a coluna em que o carro está */
export function mensagemEtapa(os: OrdemServico, origin?: string): string {
  const nome = firstName(os.veiculos?.clientes?.nome);
  const link = publicOsUrl(os.id, origin);
  const previsao = os.previsao_entrega ? relativeDay(os.previsao_entrega)?.toLowerCase() : null;

  switch (os.status) {
    case "agendado":
      return [
        `Olá, ${nome}! Aqui é da ${SHOP.nome}.`,
        `Confirmando o agendamento do ${carro(os)} para: ${servicosTexto(os)}.`,
        `Te esperamos ${relativeDay(os.data_entrada)?.toLowerCase()}. Qualquer mudança, é só avisar por aqui.`,
      ].join("\n\n");
    case "vistoria":
      return mensagemVistoria(os, origin);
    case "execucao": {
      const principal = os.servicos_lista.find((s) => /polim|vitrif|ppf|higien/i.test(s.nome))?.nome ?? os.servicos_lista[0]?.nome ?? "serviço";
      return [
        `Olá, ${nome}! Começamos agora o ${principal.toLowerCase()} do ${carro(os)}.`,
        previsao ? `Previsão de entrega: ${previsao}. Te aviso assim que ficar pronto.` : `Te aviso assim que ficar pronto.`,
        `Acompanhe a OS: ${link}`,
      ].join("\n\n");
    }
    case "pronto":
      return [
        `Olá, ${nome}! O ${carro(os)} está pronto para retirada. ✨`,
        `Serviços: ${servicosTexto(os)}.`,
        `Valor total: ${brl(os.valor_total)}.`,
        `Estamos te esperando na ${SHOP.nome}.`,
      ].join("\n\n");
    default:
      return `Olá, ${nome}! Aqui é da ${SHOP.nome}.`;
  }
}

export function mensagemVistoria(os: OrdemServico, origin?: string): string {
  const nome = firstName(os.veiculos?.clientes?.nome);
  const pertences = Object.entries(os.checklist_pertences ?? {}).filter(([, v]) => v).length;
  return [
    `Olá, ${nome}! Recebemos o ${carro(os)} aqui na ${SHOP.nome}.`,
    `OS nº ${os.numero} · entrada ${fmtDateTime(os.data_entrada)}`,
    `Serviços: ${servicosTexto(os)}\nTotal: ${brl(os.valor_total)}`,
    os.previsao_entrega ? `Previsão de entrega: ${fmtDateTime(os.previsao_entrega)}` : null,
    pertences ? `Registramos ${pertences} ${pertences === 1 ? "item" : "itens"} no carro e as fotos da vistoria.` : `Registramos as fotos da vistoria.`,
    `Veja a vistoria completa: ${publicOsUrl(os.id, origin)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function mensagemRetorno(os: OrdemServico, dias: number): string {
  const nome = firstName(os.veiculos?.clientes?.nome);
  const servico =
    os.servicos_lista.find((s) => /vitrif|higien|ppf/i.test(s.nome))?.nome ?? os.servicos_lista[0]?.nome ?? "serviço";
  return [
    `Olá, ${nome}! Tudo bem? Aqui é da ${SHOP.nome}.`,
    `Já são ${dias} dias desde a ${servico.toLowerCase()} do ${carro(os)}. Está na hora da manutenção para manter o brilho e a proteção em dia.`,
    `Quer que eu reserve um horário para você esta semana?`,
  ].join("\n\n");
}
