-- DetailFlow — schema inicial (já aplicado no projeto Supabase "detailflow")

-- ===== Equipe (allowlist de quem pode acessar o painel) =====
create table public.equipe (
  email text primary key,
  nome text,
  created_at timestamptz not null default now()
);

create or replace function public.is_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.equipe e
    where lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ===== Catálogo de serviços (preços pré-cadastrados) =====
create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  preco numeric(10,2) not null default 0,
  dias_retorno int,
  ativo boolean not null default true,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  telefone_whatsapp text not null,
  created_at timestamptz not null default now()
);

create table public.veiculos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  placa text not null,
  modelo text not null,
  cor text,
  created_at timestamptz not null default now(),
  constraint veiculos_placa_formato check (placa = upper(regexp_replace(placa, '[^A-Za-z0-9]', '', 'g')))
);
create unique index veiculos_placa_key on public.veiculos (placa);
create index veiculos_cliente_idx on public.veiculos (cliente_id);

create table public.ordens_servico (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  veiculo_id uuid not null references public.veiculos(id) on delete restrict,
  servicos_lista jsonb not null default '[]'::jsonb,
  valor_total numeric(10,2) not null default 0,
  status text not null default 'agendado'
    check (status in ('agendado','vistoria','execucao','pronto','entregue','cancelado')),
  checklist_pertences jsonb not null default '{}'::jsonb,
  observacoes_avarias text,
  assinatura_url text,
  data_entrada timestamptz not null default now(),
  previsao_entrega timestamptz,
  data_entrega timestamptz,
  dias_retorno_manutencao int,
  retorno_contatado_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index os_status_idx on public.ordens_servico (status);
create index os_veiculo_idx on public.ordens_servico (veiculo_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'entregue' and old.status is distinct from 'entregue' and new.data_entrega is null then
    new.data_entrega := now();
  end if;
  return new;
end $$;

create trigger os_touch before update on public.ordens_servico
for each row execute function public.touch_updated_at();

create table public.vistoria_fotos (
  id uuid primary key default gen_random_uuid(),
  os_id uuid not null references public.ordens_servico(id) on delete cascade,
  foto_url text not null,
  legenda text,
  etapa text not null default 'entrada' check (etapa in ('entrada','execucao','entrega')),
  created_at timestamptz not null default now()
);
create index fotos_os_idx on public.vistoria_fotos (os_id);

-- ===== RLS: só a equipe =====
alter table public.equipe enable row level security;
alter table public.servicos enable row level security;
alter table public.clientes enable row level security;
alter table public.veiculos enable row level security;
alter table public.ordens_servico enable row level security;
alter table public.vistoria_fotos enable row level security;

create policy equipe_read on public.equipe for select to authenticated using (public.is_equipe());
create policy servicos_all on public.servicos for all to authenticated using (public.is_equipe()) with check (public.is_equipe());
create policy clientes_all on public.clientes for all to authenticated using (public.is_equipe()) with check (public.is_equipe());
create policy veiculos_all on public.veiculos for all to authenticated using (public.is_equipe()) with check (public.is_equipe());
create policy os_all on public.ordens_servico for all to authenticated using (public.is_equipe()) with check (public.is_equipe());
create policy fotos_all on public.vistoria_fotos for all to authenticated using (public.is_equipe()) with check (public.is_equipe());

-- ===== Visualização pública da OS (link enviado ao cliente) =====
create or replace function public.os_publica(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'numero', o.numero, 'status', o.status,
    'servicos', o.servicos_lista, 'valor_total', o.valor_total,
    'checklist_pertences', o.checklist_pertences,
    'observacoes_avarias', o.observacoes_avarias,
    'assinatura_url', o.assinatura_url,
    'data_entrada', o.data_entrada, 'previsao_entrega', o.previsao_entrega,
    'veiculo', jsonb_build_object('placa', v.placa, 'modelo', v.modelo, 'cor', v.cor),
    'cliente_nome', split_part(c.nome, ' ', 1),
    'fotos', coalesce((
      select jsonb_agg(jsonb_build_object('url', f.foto_url, 'legenda', f.legenda, 'etapa', f.etapa) order by f.created_at)
      from public.vistoria_fotos f where f.os_id = o.id
    ), '[]'::jsonb)
  )
  from public.ordens_servico o
  join public.veiculos v on v.id = o.veiculo_id
  join public.clientes c on c.id = v.cliente_id
  where o.id = p_id and o.status <> 'cancelado';
$$;

revoke all on function public.os_publica(uuid) from public;
grant execute on function public.os_publica(uuid) to anon, authenticated;
revoke all on function public.is_equipe() from public, anon;
grant execute on function public.is_equipe() to authenticated;

-- ===== Storage: bucket vistorias (leitura pública por URL, escrita só equipe) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vistorias', 'vistorias', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy vistorias_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'vistorias' and public.is_equipe());
create policy vistorias_update on storage.objects for update to authenticated
  using (bucket_id = 'vistorias' and public.is_equipe());
create policy vistorias_delete on storage.objects for delete to authenticated
  using (bucket_id = 'vistorias' and public.is_equipe());

-- ===== Dados iniciais =====
insert into public.equipe (email, nome) values ('wenderbrand@gmail.com', 'Wender');

insert into public.servicos (nome, preco, dias_retorno, ordem) values
  ('Lavagem Detalhada', 150, null, 1),
  ('Higienização Interna', 350, 90, 2),
  ('Polimento Técnico', 900, null, 3),
  ('Vitrificação', 1800, 180, 4),
  ('Vitrificação de Vidros', 250, 90, 5),
  ('Descontaminação de Pintura', 250, null, 6),
  ('PPF', 3500, 30, 7),
  ('Revitalização de Plásticos', 180, null, 8);

-- realtime do quadro
alter publication supabase_realtime add table public.ordens_servico;
