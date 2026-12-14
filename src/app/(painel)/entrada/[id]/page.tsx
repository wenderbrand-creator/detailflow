"use client";
import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardCheck, ExternalLink, Loader2, UserCheck } from "lucide-react";
import { DIAS_RETORNO, FORMAS, PERTENCES } from "@/lib/config";
import { supabase, BUCKET } from "@/lib/supabase";
import { OS_SELECT, type Forma, type Funcionario, type OrdemServico, type Servico } from "@/lib/types";
import {
  brl,
  brlShort,
  displayPlaca,
  fmtDate,
  formatPhone,
  normalizePlaca,
  onlyDigits,
  placaValida,
  toLocalInput,
  waLink,
} from "@/lib/format";
import { mensagemEtapa, mensagemVistoria, publicOsUrl } from "@/lib/whatsapp";
import { Plate } from "@/components/plate";
import { PhotoPicker, type FotoItem } from "@/components/photo-picker";
import { SignaturePad, type SignatureHandle } from "@/components/signature-pad";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { DateTimePicker } from "@/components/date-time-picker";

type Modo = "entrada" | "agendar";

function defaultPrevisao() {
  const d = new Date();
  d.setHours(d.getHours() < 12 ? 18 : 12, 0, 0, 0);
  if (d.getHours() === 12) d.setDate(d.getDate() + 1);
  return toLocalInput(d);
}

export default function EntradaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const editId = id === "nova" ? null : id;

  const [catalogo, setCatalogo] = useState<Servico[]>([]);
  const [catStatus, setCatStatus] = useState<"loading" | "ok" | "vazio" | "erro">("loading");
  const [loadingOs, setLoadingOs] = useState(!!editId);
  const [osOriginal, setOsOriginal] = useState<OrdemServico | null>(null);

  const [modo, setModo] = useState<Modo>("entrada");
  const [placa, setPlaca] = useState("");
  const [busca, setBusca] = useState<"idle" | "buscando" | "achou" | "novo">("idle");
  const [ultimaVisita, setUltimaVisita] = useState<string | null>(null);
  const [veiculoId, setVeiculoId] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [modelo, setModelo] = useState("");
  const [cor, setCor] = useState("");
  const [nome, setNome] = useState("");
  const [fone, setFone] = useState("");

  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [agendadoPara, setAgendadoPara] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
    return toLocalInput(d);
  });
  const [previsao, setPrevisao] = useState(defaultPrevisao);
  const [diasRetorno, setDiasRetorno] = useState<number>(0);
  const retornoTocado = useRef(false);

  const [pertences, setPertences] = useState<Record<string, boolean>>({});
  const [avarias, setAvarias] = useState("");
  const [fotos, setFotos] = useState<FotoItem[]>([]);
  const fotosIniciais = useRef<FotoItem[]>([]);
  const sig = useRef<SignatureHandle>(null);
  const [sigEmpty, setSigEmpty] = useState(true);
  const [assinaturaUrl, setAssinaturaUrl] = useState<string | null>(null);
  const [reassinar, setReassinar] = useState(false);

  const [saving, setSaving] = useState<string | null>(null);
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [responsavel, setResponsavel] = useState("");
  const [sinal, setSinal] = useState("");
  const [sinalForma, setSinalForma] = useState<Forma>("pix");

  // vindo da Agenda: ?agendar=AAAA-MM-DD
  useEffect(() => {
    if (editId) return;
    const params = new URLSearchParams(window.location.search);
    const pl = params.get("placa");
    if (pl) setPlaca(normalizePlaca(pl));
    const q = params.get("agendar");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) {
      setModo("agendar");
      setAgendadoPara(`${q}T08:00`);
      setPrevisao(`${q}T18:00`);
    }
  }, [editId]);

  useEffect(() => {
    supabase()
      .from("funcionarios")
      .select("*")
      .eq("ativo", true)
      .order("nome")
      .then(({ data }) => setFuncionarios((data ?? []) as Funcionario[]));
  }, []);
  const [erro, setErro] = useState<string | null>(null);
  const [salva, setSalva] = useState<OrdemServico | null>(null);

  // catálogo
  useEffect(() => {
    supabase()
      .from("servicos")
      .select("*")
      .eq("ativo", true)
      .order("ordem")
      .then(({ data, error }) => {
        if (error) return setCatStatus("erro");
        setCatalogo((data ?? []) as Servico[]);
        setCatStatus(data?.length ? "ok" : "vazio");
      });
  }, []);

  // modo edição / completar vistoria de um agendamento
  useEffect(() => {
    if (!editId) return;
    (async () => {
      const sb = supabase();
      const [{ data: os }, { data: fts }] = await Promise.all([
        sb.from("ordens_servico").select(OS_SELECT).eq("id", editId).single(),
        sb.from("vistoria_fotos").select("id, foto_url, legenda").eq("os_id", editId).order("created_at"),
      ]);
      if (!os) {
        setErro("OS não encontrada.");
        setLoadingOs(false);
        return;
      }
      const o = os as OrdemServico;
      setOsOriginal(o);
      setModo("entrada");
      setPlaca(o.veiculos!.placa);
      setVeiculoId(o.veiculo_id);
      setClienteId(o.veiculos!.cliente_id);
      setModelo(o.veiculos!.modelo);
      setCor(o.veiculos!.cor ?? "");
      setNome(o.veiculos!.clientes.nome);
      setFone(formatPhone(o.veiculos!.clientes.telefone_whatsapp));
      setBusca("achou");
      setSelecionados(o.servicos_lista.map((s) => s.id));
      if (o.previsao_entrega) setPrevisao(toLocalInput(new Date(o.previsao_entrega)));
      setDiasRetorno(o.dias_retorno_manutencao ?? 0);
      setResponsavel(o.responsavel_id ?? "");
      retornoTocado.current = true;
      setPertences(o.checklist_pertences ?? {});
      setAvarias(o.observacoes_avarias ?? "");
      setAssinaturaUrl(o.assinatura_url);
      const existentes: FotoItem[] = (fts ?? []).map((f) => ({
        key: f.id,
        id: f.id,
        url: f.foto_url,
        preview: f.foto_url,
        legenda: f.legenda ?? "",
        status: "ready",
      }));
      fotosIniciais.current = existentes;
      setFotos(existentes);
      setLoadingOs(false);
    })();
  }, [editId]);

  // busca por placa
  useEffect(() => {
    if (editId) return;
    const p = normalizePlaca(placa);
    if (!placaValida(p)) {
      if (busca !== "idle") {
        setBusca("idle");
        setVeiculoId(null);
        setClienteId(null);
      }
      return;
    }
    let alive = true;
    setBusca("buscando");
    (async () => {
      const sb = supabase();
      const { data: v } = await sb
        .from("veiculos")
        .select("id, cliente_id, placa, modelo, cor, clientes(id, nome, telefone_whatsapp)")
        .eq("placa", p)
        .maybeSingle();
      if (!alive) return;
      if (v) {
        const c = v.clientes as unknown as { id: string; nome: string; telefone_whatsapp: string };
        setVeiculoId(v.id);
        setClienteId(v.cliente_id);
        setModelo(v.modelo);
        setCor(v.cor ?? "");
        setNome(c.nome);
        setFone(formatPhone(c.telefone_whatsapp));
        setBusca("achou");
        const { data: ult } = await sb
          .from("ordens_servico")
          .select("data_entrada")
          .eq("veiculo_id", v.id)
          .order("data_entrada", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (alive) setUltimaVisita(ult?.data_entrada ?? null);
      } else {
        setVeiculoId(null);
        setClienteId(null);
        setUltimaVisita(null);
        setBusca("novo");
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placa, editId]);

  const itens = useMemo(
    () =>
      catalogo
        .filter((s) => selecionados.includes(s.id))
        .map((s) => {
          // preço combinado na OS/orçamento vale mais que o da tabela
          const combinado = osOriginal?.servicos_lista.find((x) => x.id === s.id);
          return { id: s.id, nome: s.nome, preco: combinado ? Number(combinado.preco) : Number(s.preco) };
        }),
    [catalogo, selecionados, osOriginal]
  );
  // serviços que vieram da OS mas saíram do catálogo continuam valendo
  const itensFinal = useMemo(() => {
    const extras = (osOriginal?.servicos_lista ?? []).filter((s) => selecionados.includes(s.id) && !catalogo.some((c) => c.id === s.id));
    return [...itens, ...extras];
  }, [itens, osOriginal, selecionados, catalogo]);
  const descontoOS = Number(osOriginal?.desconto ?? 0);
  const total = Math.max(0, itensFinal.reduce((s, i) => s + i.preco, 0) - descontoOS);

  // sugere o retorno de manutenção pelo serviço escolhido (o menor prazo)
  useEffect(() => {
    if (retornoTocado.current) return;
    const prazos = catalogo.filter((s) => selecionados.includes(s.id) && s.dias_retorno).map((s) => s.dias_retorno!);
    setDiasRetorno(prazos.length ? Math.min(...prazos) : 0);
  }, [selecionados, catalogo]);

  const toggle = (id: string) => setSelecionados((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const faltando = [
    !placaValida(placa) && "placa",
    !modelo.trim() && "modelo",
    !nome.trim() && "nome do cliente",
    onlyDigits(fone).length < 10 && "WhatsApp",
    itensFinal.length === 0 && "um serviço",
  ].filter(Boolean) as string[];

  async function salvar() {
    if (faltando.length) {
      setErro(`Falta: ${faltando.join(", ")}.`);
      return;
    }
    if (fotos.some((f) => f.status === "compressing")) {
      setErro("Espere as fotos terminarem de processar.");
      return;
    }
    setErro(null);
    const sb = supabase();
    try {
      setSaving("Salvando cliente…");
      const telefone = onlyDigits(fone);
      let cid = clienteId;
      if (cid) {
        await sb.from("clientes").update({ nome: nome.trim(), telefone_whatsapp: telefone }).eq("id", cid).throwOnError();
      } else {
        const { data } = await sb.from("clientes").insert({ nome: nome.trim(), telefone_whatsapp: telefone }).select("id").single().throwOnError();
        cid = data!.id;
      }

      let vid = veiculoId;
      const vPayload = { cliente_id: cid, placa: normalizePlaca(placa), modelo: modelo.trim(), cor: cor.trim() || null };
      if (vid) {
        await sb.from("veiculos").update(vPayload).eq("id", vid).throwOnError();
      } else {
        const { data } = await sb.from("veiculos").insert(vPayload).select("id").single().throwOnError();
        vid = data!.id;
      }

      setSaving("Salvando OS…");
      const status = modo === "agendar" ? "agendado" : osOriginal && osOriginal.status !== "agendado" ? osOriginal.status : "vistoria";
      const osPayload = {
        veiculo_id: vid,
        servicos_lista: itensFinal,
        valor_total: total,
        status,
        checklist_pertences: pertences,
        observacoes_avarias: avarias.trim() || null,
        data_entrada:
          modo === "agendar"
            ? new Date(agendadoPara).toISOString()
            : osOriginal && osOriginal.status !== "agendado"
              ? osOriginal.data_entrada
              : new Date().toISOString(),
        previsao_entrega: previsao ? new Date(previsao).toISOString() : null,
        dias_retorno_manutencao: diasRetorno || null,
        responsavel_id: responsavel || null,
      };
      let osId = osOriginal?.id;
      if (osId) {
        await sb.from("ordens_servico").update(osPayload).eq("id", osId).throwOnError();
      } else {
        const { data } = await sb.from("ordens_servico").insert(osPayload).select("id").single().throwOnError();
        osId = data!.id;
      }

      // sinal antecipado vira lançamento no financeiro
      const valorSinal = Number(sinal.replace(",", "."));
      if (valorSinal > 0) {
        await sb
          .from("lancamentos")
          .insert({ tipo: "entrada", categoria: "sinal", descricao: `Sinal OS · ${normalizePlaca(placa)}`, valor: valorSinal, forma: sinalForma, os_id: osId })
          .throwOnError();
      }

      // fotos removidas
      const removidas = fotosIniciais.current.filter((f) => !fotos.some((x) => x.id === f.id));
      if (removidas.length) {
        await sb.from("vistoria_fotos").delete().in("id", removidas.map((f) => f.id!));
        const paths = removidas.map((f) => f.url!.split(`/${BUCKET}/`)[1]).filter(Boolean);
        if (paths.length) await sb.storage.from(BUCKET).remove(paths);
      }
      // legendas alteradas nas existentes
      for (const f of fotos.filter((x) => x.id)) {
        const ini = fotosIniciais.current.find((i) => i.id === f.id);
        if (ini && ini.legenda !== f.legenda) await sb.from("vistoria_fotos").update({ legenda: f.legenda || null }).eq("id", f.id!);
      }
      // fotos novas
      const novas = fotos.filter((f) => !f.id && f.blob);
      for (let i = 0; i < novas.length; i++) {
        setSaving(`Enviando fotos ${i + 1} de ${novas.length}…`);
        const path = `${osId}/${crypto.randomUUID()}.jpg`;
        await sb.storage.from(BUCKET).upload(path, novas[i].blob!, { contentType: "image/jpeg", cacheControl: "31536000" }).then((r) => {
          if (r.error) throw r.error;
        });
        const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        await sb.from("vistoria_fotos").insert({ os_id: osId, foto_url: url, legenda: novas[i].legenda || null, etapa: "entrada" }).throwOnError();
      }

      // assinatura
      if (sig.current && !sig.current.isEmpty()) {
        setSaving("Salvando assinatura…");
        const blob = await sig.current.toBlob();
        if (blob) {
          const path = `${osId}/assinatura-${Date.now()}.png`;
          const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/png" });
          if (up.error) throw up.error;
          const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
          await sb.from("ordens_servico").update({ assinatura_url: url }).eq("id", osId).throwOnError();
        }
      }

      const { data: final } = await sb.from("ordens_servico").select(OS_SELECT).eq("id", osId!).single();
      setSalva(final as OrdemServico);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErro(`Não consegui salvar: ${(e as Error).message ?? "erro desconhecido"}. Confira a internet e tente de novo.`);
    } finally {
      setSaving(null);
    }
  }

  if (salva) return <Sucesso os={salva} agendado={salva.status === "agendado"} />;

  const titulo = editId ? (osOriginal?.status === "agendado" ? "Vistoria de entrada" : "Editar vistoria") : "Nova entrada";
  const mostrarVistoria = modo === "entrada";

  return (
    <div className="min-h-dvh pb-[calc(108px+env(safe-area-inset-bottom))] lg:pb-0">
      <header className="safe-t sticky top-0 z-30 bg-bg/95 lg:static lg:bg-transparent">
        <div className="mx-auto flex h-14 max-w-[720px] items-center gap-2 px-2 lg:h-20 lg:max-w-none lg:gap-3 lg:px-8">
          <Link href="/" className="press flex h-10 w-10 items-center justify-center rounded-full text-muted hover:text-ink" aria-label="Voltar ao pátio">
            <ArrowLeft size={22} />
          </Link>
          <h1 className="flex-1 text-[18px] font-semibold lg:text-[40px] lg:leading-none lg:tracking-[-0.035em]">{titulo}</h1>
          {osOriginal && <span className="tnum pr-2 text-[13px] text-meta">OS nº {osOriginal.numero}</span>}
        </div>
      </header>

      {loadingOs ? (
        <div className="flex justify-center py-24">
          <Loader2 className="animate-spin text-meta" />
        </div>
      ) : (
        <div className="mx-auto max-w-[720px] px-4 lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-5 lg:px-8 lg:pb-10">
          <div className="min-w-0">
          {!editId && (
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-surface p-1 lg:mt-0 lg:mb-4 lg:w-[360px] lg:bg-raised" role="tablist">
              {(
                [
                  ["entrada", "Carro chegou"],
                  ["agendar", "Só agendar"],
                ] as const
              ).map(([m, l]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={modo === m}
                  onClick={() => setModo(m)}
                  className={`press h-10 rounded-full text-[14px] font-semibold transition-colors ${modo === m ? "bg-raised-2 text-ink lg:bg-surface lg:shadow-[0_2px_10px_rgba(0,0,0,0.2)]" : "text-meta"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          )}

          {/* Placa */}
          <Section title="Carro">
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
              <Plate placa={placa || ""} size="md" />
              <input
                className="field !h-12 flex-1 !bg-raised font-[family-name:var(--font-plate)] !text-[22px] font-semibold tracking-[0.08em] uppercase"
                placeholder="ABC1D23"
                value={displayPlaca(placa)}
                onChange={(e) => setPlaca(normalizePlaca(e.target.value))}
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={8}
                disabled={!!editId}
                aria-label="Placa"
                autoFocus={!editId}
              />
            </div>
            {busca === "buscando" && (
              <p className="mt-2 flex items-center gap-2 text-[13px] text-meta">
                <Loader2 size={14} className="animate-spin" /> Procurando placa…
              </p>
            )}
            {busca === "achou" && !editId && (
              <p className="anim-rise mt-2 flex items-center gap-2 text-[14px] text-ok">
                <UserCheck size={16} /> Cliente da casa{ultimaVisita ? ` · última visita ${fmtDate(ultimaVisita)}` : ""}. Dados preenchidos.
              </p>
            )}
            {busca === "novo" && <p className="anim-rise mt-2 text-[14px] text-muted">Carro novo por aqui. Preencha os dados abaixo.</p>}

            <div className="mt-3 grid grid-cols-[1fr_120px] gap-2">
              <Field label="Modelo">
                <input className="field" value={modelo} onChange={(e) => setModelo(e.target.value)} placeholder="Ex.: Jeep Compass" />
              </Field>
              <Field label="Cor">
                <input className="field" value={cor} onChange={(e) => setCor(e.target.value)} placeholder="Preto" />
              </Field>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Field label="Cliente">
                <input className="field" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" placeholder="Nome e sobrenome" />
              </Field>
              <Field label="WhatsApp">
                <input
                  className="field tnum"
                  value={fone}
                  onChange={(e) => setFone(formatPhone(e.target.value))}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(31) 99999-9999"
                />
              </Field>
            </div>
          </Section>

          {/* Serviços */}
          <Section title="Serviços" aside={<span className="tnum text-[15px] font-semibold text-gold">{brl(total)}</span>}>
            {catStatus === "loading" ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div key={i} className="h-[64px] animate-pulse rounded-2xl bg-white/[0.06]" />
                ))}
              </div>
            ) : catStatus !== "ok" ? (
              <div className="hatch-dark rounded-2xl px-5 py-6 text-[14px] text-muted">
                {catStatus === "erro"
                  ? "Não consegui carregar os serviços. Confira a internet e recarregue a página."
                  : "Nenhum serviço disponível. Se você acabou de entrar, saia e entre de novo; senão, cadastre os serviços na aba Serviços."}{" "}
                <Link href="/servicos" className="font-semibold text-gold">
                  Abrir Serviços
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {catalogo.map((s) => {
                  const on = selecionados.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggle(s.id)}
                      aria-pressed={on}
                      className={`lift relative flex min-h-[64px] flex-col justify-center rounded-2xl px-3.5 py-2.5 text-left ${
                        on ? "anim-pop bg-amber text-amber-ink" : "bg-surface hover:bg-raised"
                      }`}
                    >
                      <span className="pr-5 text-[14px] leading-tight font-semibold">{s.nome}</span>
                      <span className={`tnum mt-0.5 text-[13px] ${on ? "text-amber-ink/75" : "text-meta"}`}>{brlShort(s.preco)}</span>
                      {on && <Check size={16} strokeWidth={3} className="absolute top-2.5 right-2.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Datas */}
          <Section title="Prazos">
            <div className="grid gap-2 sm:grid-cols-2">
              {modo === "agendar" && <DateTimePicker label="Agendado para" value={agendadoPara} onChange={setAgendadoPara} />}
              <DateTimePicker label="Previsão de entrega" value={previsao} onChange={setPrevisao} />
            </div>
            <p className="mt-4 mb-2 text-[13px] text-muted">Chamar para manutenção depois de</p>
            <div className="grid grid-cols-4 gap-1.5">
              {DIAS_RETORNO.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    retornoTocado.current = true;
                    setDiasRetorno(d);
                  }}
                  className={`lift h-11 rounded-xl text-[14px] font-semibold ${diasRetorno === d ? "bg-ink text-bg" : "bg-surface text-muted hover:bg-raised"}`}
                >
                  {d === 0 ? "Não chamar" : `${d} dias`}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Field label="Quem vai executar">
                <select className="field" value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
                  <option value="">{funcionarios.length ? "Não definido" : "Cadastre a equipe em Equipe e comissões"}</option>
                  {funcionarios.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                      {f.funcao ? ` · ${f.funcao}` : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] text-muted">Sinal recebido agora (opcional)</span>
                <div className="flex gap-2">
                  <label className="relative flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[14px] text-meta">R$</span>
                    <input className="field tnum !pl-10" inputMode="decimal" placeholder="0,00" value={sinal} onChange={(e) => setSinal(e.target.value.replace(/[^0-9,.]/g, ""))} />
                  </label>
                  <select className="field !w-[130px]" value={sinalForma} onChange={(e) => setSinalForma(e.target.value as Forma)} aria-label="Forma do sinal">
                    {FORMAS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </Section>

          {mostrarVistoria && (
            <>
              <Section title="Ficou no carro">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PERTENCES.map((p) => {
                    const on = !!pertences[p.id];
                    return (
                      <label
                        key={p.id}
                        className={`press flex h-12 cursor-pointer items-center gap-3 rounded-xl px-3.5 text-[14px] transition-colors ${on ? "bg-raised-2 text-ink" : "bg-surface text-muted"}`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => setPertences((x) => ({ ...x, [p.id]: !on }))}
                          className="sr-only"
                        />
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors ${on ? "bg-amber text-amber-ink" : "bg-raised-2"}`}
                          aria-hidden
                        >
                          {on && <Check size={14} strokeWidth={3} />}
                        </span>
                        {p.label}
                      </label>
                    );
                  })}
                </div>
              </Section>

              <Section title="Fotos e avarias">
                <PhotoPicker fotos={fotos} setFotos={setFotos} />
                <textarea
                  className="field mt-3"
                  value={avarias}
                  onChange={(e) => setAvarias(e.target.value)}
                  placeholder="Riscos, amassados, pintura queimada, trincas no para-brisa…"
                  aria-label="Observações de avarias"
                />
              </Section>

              <Section title="Assinatura do cliente">
                {assinaturaUrl && !reassinar ? (
                  <div className="rounded-2xl bg-[#f4f4f1] p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={assinaturaUrl} alt="Assinatura registrada" className="mx-auto h-28 object-contain" />
                    <button type="button" onClick={() => setReassinar(true)} className="mt-1 w-full text-center text-[13px] font-medium text-[#6d6961]">
                      Assinar de novo
                    </button>
                  </div>
                ) : (
                  <>
                    <SignaturePad ref={sig} onChange={setSigEmpty} />
                    <p className="mt-2 text-[13px] text-meta">
                      Ao assinar, o cliente confirma o estado do carro, as fotos e os itens deixados no veículo.
                    </p>
                  </>
                )}
              </Section>
            </>
          )}

          {erro && <p className="anim-rise mt-6 rounded-xl bg-late-soft px-4 py-3 text-[14px] text-late lg:hidden">{erro}</p>}
          </div>
          <Resumo
            placa={placa}
            modelo={modelo}
            nome={nome}
            itens={itensFinal}
            total={total}
            previsao={previsao}
            fotos={mostrarVistoria ? fotos.length : 0}
            assinado={mostrarVistoria && !sigEmpty}
            pertences={mostrarVistoria ? PERTENCES.filter((p) => pertences[p.id]).length : 0}
            erro={erro}
            saving={saving}
            disabled={!!saving || loadingOs}
            onSave={salvar}
            label={modo === "agendar" ? "Agendar" : editId ? "Salvar vistoria" : "Registrar entrada"}
          />
        </div>
      )}

      {/* Barra de ação fixa */}
      <div className="safe-b fixed inset-x-0 bottom-0 z-40 bg-bg/95 lg:hidden">
        <div className="mx-auto flex max-w-[720px] items-center gap-3 border-t border-rule px-4 pt-3 pb-3 lg:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-meta">
              {itensFinal.length} {itensFinal.length === 1 ? "serviço" : "serviços"}
              {mostrarVistoria && fotos.length ? ` · ${fotos.length} fotos` : ""}
              {mostrarVistoria && !sigEmpty ? " · assinado" : ""}
            </p>
            <p className="tnum text-[20px] leading-tight font-semibold text-gold">{brl(total)}</p>
          </div>
          <button
            onClick={salvar}
            disabled={!!saving || loadingOs}
            className="press flex h-12 min-w-[150px] items-center justify-center gap-2 rounded-full bg-amber px-6 font-semibold text-amber-ink disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span className="max-w-[160px] truncate text-[14px]">{saving}</span>
              </>
            ) : modo === "agendar" ? (
              "Agendar"
            ) : editId ? (
              "Salvar vistoria"
            ) : (
              "Registrar entrada"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-8 lg:panel-glass lg:mt-4 lg:p-7 lg:first:mt-0">
      <div className="mb-3 flex items-baseline justify-between lg:mb-5">
        <h2 className="text-[16px] font-semibold lg:text-[19px]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] text-muted">{label}</span>
      {children}
    </label>
  );
}

function Sucesso({ os, agendado }: { os: OrdemServico; agendado: boolean }) {
  const v = os.veiculos!;
  const fone = v.clientes.telefone_whatsapp;
  return (
    <div className="safe-t mx-auto flex min-h-dvh max-w-[520px] flex-col px-5 pt-10 pb-10">
      <div className="anim-rise">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber text-amber-ink">
          <Check size={26} strokeWidth={3} />
        </span>
        <h1 className="mt-6 text-[26px] leading-tight font-semibold tracking-[-0.02em]">
          {agendado ? "Agendamento salvo" : "Entrada registrada"}
        </h1>
        <p className="mt-1 text-muted">
          OS nº {os.numero} · {v.modelo} · {v.clientes.nome}
        </p>
      </div>

      <div className="anim-rise mt-8 flex items-center gap-4 rounded-2xl bg-surface p-4">
        <Plate placa={v.placa} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] text-muted">{os.servicos_lista.map((s) => s.nome).join(", ")}</p>
          <p className="tnum text-[18px] font-semibold text-gold">{brl(os.valor_total)}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-2.5">
        <a
          href={waLink(fone, agendado ? mensagemEtapa(os) : mensagemVistoria(os))}
          target="_blank"
          rel="noreferrer"
          className="press flex h-14 items-center justify-center gap-2.5 rounded-full bg-amber text-[16px] font-semibold text-amber-ink"
        >
          <WhatsAppIcon size={20} /> {agendado ? "Confirmar no WhatsApp" : "Enviar resumo no WhatsApp"}
        </a>
        {!agendado && (
          <a
            href={publicOsUrl(os.id)}
            target="_blank"
            rel="noreferrer"
            className="press flex h-12 items-center justify-center gap-2 rounded-full bg-raised font-semibold hover:bg-raised-2"
          >
            <ExternalLink size={17} /> Ver o que o cliente recebe
          </a>
        )}
        <Link href="/" className="press flex h-12 items-center justify-center gap-2 rounded-full font-semibold text-muted hover:text-ink">
          <ClipboardCheck size={17} /> Voltar ao pátio
        </Link>
      </div>
    </div>
  );
}

function Resumo({
  placa,
  modelo,
  nome,
  itens,
  total,
  previsao,
  fotos,
  assinado,
  pertences,
  erro,
  saving,
  disabled,
  onSave,
  label,
}: {
  placa: string;
  modelo: string;
  nome: string;
  itens: { id: string; nome: string; preco: number }[];
  total: number;
  previsao: string;
  fotos: number;
  assinado: boolean;
  pertences: number;
  erro: string | null;
  saving: string | null;
  disabled: boolean;
  onSave: () => void;
  label: string;
}) {
  const passos = [
    { ok: placaValida(placa) && !!modelo.trim() && !!nome.trim(), t: "Carro e cliente" },
    { ok: itens.length > 0, t: "Serviços" },
    { ok: fotos > 0, t: fotos ? `${fotos} ${fotos === 1 ? "foto" : "fotos"}` : "Fotos" },
    { ok: assinado, t: "Assinatura" },
  ];
  return (
    <aside className="sticky top-6 hidden lg:block">
      <div className="panel-glass overflow-hidden">
        <div className="p-7">
          <p className="text-[14px] text-muted">Resumo da OS</p>
          <div className="mt-4 flex items-center gap-4">
            <Plate placa={placa} size="md" />
            <div className="min-w-0">
              <p className="truncate text-[18px] font-semibold">{modelo || "Modelo"}</p>
              <p className="truncate text-[14px] text-meta">{nome || "Cliente"}</p>
            </div>
          </div>

          <ul className="mt-6 flex flex-col gap-2">
            {itens.length === 0 && <li className="hatch-dark rounded-2xl px-4 py-5 text-center text-[13px] text-meta">Escolha os serviços</li>}
            {itens.map((i) => (
              <li key={i.id} className="anim-card flex items-center justify-between rounded-2xl bg-white/[0.05] px-4 py-3 text-[14px]">
                <span>{i.nome}</span>
                <span className="tnum text-muted">{brl(i.preco)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 grid grid-cols-4 gap-1.5">
            {passos.map((p) => (
              <div key={p.t}>
                <div className={`h-2 rounded-full ${p.ok ? "hatch-amber" : "bg-white/[0.07]"}`} />
                <p className={`mt-2 text-[11.5px] leading-tight ${p.ok ? "text-ink" : "text-meta"}`}>{p.t}</p>
              </div>
            ))}
          </div>
          {pertences > 0 && <p className="mt-3 text-[13px] text-meta">{pertences} {pertences === 1 ? "item registrado" : "itens registrados"} no carro</p>}
        </div>

        <div className="bg-white/[0.04] p-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[13px] text-meta">Total</p>
              <p className="tnum text-[44px] leading-none font-semibold tracking-[-0.04em]">
                <span className="mr-1 text-[0.45em] text-meta">R$</span>
                {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
            </div>
            {previsao && (
              <div className="text-right">
                <p className="text-[13px] text-meta">Entrega</p>
                <p className="tnum text-[14px]">{new Date(previsao).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às")}</p>
              </div>
            )}
          </div>
          {erro && <p className="anim-rise mt-4 rounded-2xl bg-late-soft px-4 py-3 text-[13px] text-late">{erro}</p>}
          <button
            onClick={onSave}
            disabled={disabled}
            className="shine lift glow mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-amber text-[15px] font-bold text-amber-ink disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" /> {saving}
              </>
            ) : (
              label
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
