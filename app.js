const { esc, brl, data, ETAPAS } = U;
const tela = document.getElementById("tela");
let eu, cfg;

function topo(rota) {
  const m = [["", "Início"], ["feed", "Feed"], ["precos", "Preços"], ["obras", "Minhas obras"]];
  document.getElementById("topo").innerHTML = `<header><a class="marca" href="#/"><b>FDCN</b>Construções e Reformas</a>${eu ? '<button class="entrar" id="sair">Sair</button>' : '<a class="entrar" href="#/entrar">Entrar</a>'}</header>
  <nav aria-label="Menu">${m.map(([r, n]) => `<a href="#/${r}" class="${r === rota ? "ativo" : ""}">${n}</a>`).join("")}</nav>`;
  const s = document.getElementById("sair"); if (s) s.onclick = async () => { await DB.logout(); location.hash = "#/"; render(); };
}
const redes = () => `<div class="duo">${[["instagram", "Instagram"], ["facebook", "Facebook"]].filter(([k]) => U.link(cfg[k])).map(([k, n]) => `<a class="btn sec" target="_blank" rel="noopener" href="${esc(cfg[k])}">${n}</a>`).join("")}</div>`;
const barra = e => `<div class="barra"><i style="width:${(ETAPAS.indexOf(e) + 1) / ETAPAS.length * 100}%"></i></div>`;
const campo = (rotulo, nome, tipo = "text", extra = "required") => `<label>${rotulo}<input name="${nome}" type="${tipo}" ${extra}></label>`;
const ordem = (a, b) => String(a.criado_em || "").localeCompare(String(b.criado_em || ""));
function enviar(fn) {
  const f = tela.querySelector("form");
  f.onsubmit = async ev => { ev.preventDefault(); const b = f.querySelector("button"); b.disabled = true;
    try { await fn(U.form(f)); } catch (e) { U.aviso(e.message); } b.disabled = false; };
}

const telas = {
  async ""() {
    const obras = (await DB.list("obras", { portfolio: true })).sort((a, b) => String(b.criado_em).localeCompare(a.criado_em));
    const cards = await Promise.all(obras.map(async o => {
      const f = (await DB.list("fotos", { obra_id: o.id })).sort(ordem).find(x => x.tipo !== "video"), u = f ? await DB.url("obras", f.path) : "";
      return `<a href="#/obra/${esc(o.id)}" style="text-decoration:none;color:inherit"><article class="card">${u ? `<img class="capa" src="${esc(u)}" alt="${esc(o.nome)}">` : '<div class="capa vazio">Sem foto ainda</div>'}<div class="pad"><strong>${esc(o.nome)}</strong>
        <span class="sub">${esc([o.cliente_exibicao, o.bairro].filter(Boolean).join(" · "))}</span>${barra(o.etapa)}<span class="sub">Etapa: ${esc(o.etapa)}</span></div></article></a>`;
    }));
    return `<h1>Sua obra ou reforma, do começo ao acabamento</h1><a class="btn" href="#/visita">Solicitar visita para orçamento</a>
      <h2>Obras em destaque</h2><div class="grade">${cards.join("") || '<p class="sub">Em breve.</p>'}</div>${redes()}`;
  },
  async obra(id) {
    const [o] = id ? await DB.list("obras", { id }) : [];
    if (!o || !(o.portfolio || eu?.admin || (eu && o.cliente_id === eu.id)))
      return `<h1>Obra não encontrada</h1><p class="sub">Esta obra não existe ou não está disponível para visitantes.</p><a class="btn sec" href="#/">Voltar ao início</a>`;
    let erroPosts = "";
    const [posts, arquivos] = await Promise.all([DB.list("obra_posts", { obra_id: o.id }).catch(e => { erroPosts = e.message; return []; }), DB.list("fotos", { obra_id: o.id })]);
    const m = (await Promise.all(arquivos.sort(ordem).map(async f => ({ tipo: f.tipo, post: f.post_id, u: await DB.url("obras", f.path) })))).filter(x => x.u);
    const capa = m.find(x => x.tipo !== "video"), galeria = m.filter(x => !x.post), porPost = pid => m.filter(x => x.post === pid);
    posts.sort((a, b) => String(b.data).localeCompare(String(a.data)) || String(b.criado_em).localeCompare(String(a.criado_em)));
    const i = Math.max(0, ETAPAS.indexOf(o.etapa)), fim = o.etapa === "Concluído";
    const datas = posts.map(p => p.data).filter(Boolean).sort();
    const dias = datas.length ? Math.max(1, Math.round((new Date((fim ? datas[datas.length - 1] : U.hoje()) + "T12:00:00") - new Date(datas[0] + "T12:00:00")) / 864e5) + 1) : 0;
    const grade = l => l.length ? `<div class="ob-g n${Math.min(l.length, 3)}">${l.map(x => x.tipo === "video"
      ? `<video src="${esc(x.u)}" controls playsinline preload="metadata"></video>`
      : `<a href="${esc(x.u)}" target="_blank" rel="noopener"><img src="${esc(x.u)}" alt="Foto da obra ${esc(o.nome)}" loading="lazy"></a>`).join("")}</div>` : "";
    const passos = `<div class="ob-passos">${ETAPAS.map((e, n) => { const f = fim || n < i, a = !fim && n === i;
      return `<div class="ob-p ${f ? "f" : a ? "a" : ""}"><span class="ob-d">${f ? "✓" : n + 1}</span><small>${esc(e)}</small></div>`; }).join("")}</div>`;
    return `<style>
      .ob-pill{font-size:12px;padding:3px 10px;border-radius:999px;background:#ecece7;color:#555}
      .ob-passos{display:flex;margin:6px 0 4px}.ob-p{flex:1;text-align:center;position:relative;font-size:12px;color:#666}
      .ob-p::before{content:"";position:absolute;top:13px;left:-50%;width:100%;height:2px;background:#d4d4cf}.ob-p:first-child::before{display:none}
      .ob-p.f::before,.ob-p.a::before{background:#2c2c2c}
      .ob-d{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;width:26px;height:26px;margin:0 auto 4px;border-radius:50%;border:1.5px solid #bdbdb6;background:#fff;font-size:12px}
      .ob-p small{display:block}.ob-p.f .ob-d{background:#2c2c2c;border-color:#2c2c2c;color:#fff}
      .ob-p.a .ob-d{background:#F4B800;border-color:#F4B800;color:#2c2c2c;font-weight:600}.ob-p.a small{color:#2c2c2c;font-weight:600}
      .ob-post{border-top:1px solid #e5e5e0;padding:14px 0}.ob-post:first-of-type{border-top:0}
      .ob-ph{display:flex;align-items:center;gap:8px;margin-bottom:6px}
      .ob-tag{font-size:12px;padding:2px 10px;border-radius:999px;background:#ecece7;color:#555}
      .ob-g{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ob-g.n1{grid-template-columns:1fr}.ob-g.n3>*:first-child{grid-column:1/-1}
      .ob-g a{display:block}.ob-g img,.ob-g video{width:100%;height:150px;object-fit:cover;border-radius:8px;display:block;background:#000}
      .ob-g video{object-fit:contain}.ob-g.n1 img,.ob-g.n1 video{height:auto;max-height:420px}.ob-g.n3>*:first-child img,.ob-g.n3>video:first-child{height:220px}
    </style>
      <a href="#/">← Todas as obras</a>
      ${capa ? `<img src="${esc(capa.u)}" alt="${esc(o.nome)}" style="width:100%;height:200px;object-fit:cover;border-radius:12px;display:block;margin:10px 0">` : ""}
      <h1>${esc(o.nome)}</h1><p class="sub">${esc([o.cliente_exibicao, o.bairro].filter(Boolean).join(" · "))}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${dias ? `<span class="ob-pill">${dias} ${dias === 1 ? "dia" : "dias"} de obra</span>` : ""}${posts.length ? `<span class="ob-pill">${posts.length} ${posts.length === 1 ? "publicação" : "publicações"}</span>` : ""}</div>
      <section class="card pad">${passos}</section>
      ${o.descricao ? `<section class="card pad"><h2>Sobre a obra</h2><p style="white-space:pre-line">${esc(o.descricao)}</p></section>` : ""}
      <h2>Diário da obra</h2>
      ${posts.length ? `<section class="card pad">${posts.map(p => `<article class="ob-post"><div class="ob-ph"><strong>${data(p.data)}</strong>${p.etapa ? `<span class="ob-tag">${esc(p.etapa)}</span>` : ""}</div>${p.texto ? `<p style="white-space:pre-line;margin:0 0 10px">${esc(p.texto)}</p>` : ""}${grade(porPost(p.id))}</article>`).join("")}</section>` : (erroPosts ? `<p class="sub">Não foi possível carregar o diário: ${esc(erroPosts)}</p>` : '<p class="sub">Ainda não há publicações.</p>')}
      ${galeria.length ? `<h2>Galeria</h2><section class="card pad">${grade(galeria)}</section>` : ""}
      <a class="btn" href="#/visita">Quero uma obra como esta — solicitar visita</a>`;
  },
  async feed() {
    const l = (await DB.list("publicacoes")).sort((a, b) => String(b.criado_em).localeCompare(a.criado_em));
    const c = await Promise.all(l.map(async p => {
      const u = esc(await DB.url("feed", p.path));
      return `<article class="card">${p.tipo === "video" ? `<video class="midia" src="${u}" controls playsinline preload="metadata"></video>` : `<img class="midia" src="${u}" alt="${esc(p.legenda)}" loading="lazy">`}
        <div class="pad"><strong>${esc(p.legenda)}</strong><span class="sub">${data(p.criado_em)}</span></div></article>`;
    }));
    return `<h1>Dia a dia das obras</h1><div class="grade">${c.join("") || '<p class="sub">Ainda não há publicações.</p>'}</div>`;
  },
  async precos() {
    const l = (await DB.list("precos", { visivel: true })).sort((a, b) => (a.categoria + a.servico).localeCompare(b.categoria + b.servico)), cats = [...new Set(l.map(p => p.categoria))];
    return `<h1>Preços de referência</h1><p class="sub">Somente mão de obra, sem material. O valor final é definido após a visita.</p><div class="grade">${cats.map(c => `<section class="card"><h2 style="padding:8px 12px">${esc(c)}</h2>
      ${l.filter(p => p.categoria === c).map(p => `<div class="item"><span>${esc(p.servico)}</span><strong>${p.valor ? `a partir de ${brl(p.valor)}${p.unidade ? "/" + esc(p.unidade) : ""}` : "sob consulta"}</strong></div>`).join("")}</section>`).join("")}</div>
      <a class="btn" href="#/visita">Solicitar visita</a>`;
  },
  async visita() {
    return `<h1>Solicitar visita</h1><p class="sub">Preencha e envie pelo WhatsApp. Depois anexe fotos do local na conversa.</p>
    <form class="pad">${campo("Nome", "nome", "text", `required value="${esc(eu?.nome)}"`)}${campo("Bairro", "bairro")}${campo("Serviço", "servico", "text", 'required placeholder="Ex.: reforma de banheiro"')}${campo("Melhor horário", "hora", "text", 'placeholder="Ex.: sábado de manhã"')}
    <button>Enviar pelo WhatsApp</button><p class="sub" style="text-align:center">${esc(cfg.telefone)}</p></form>`;
  },
  async entrar() {
    return `<h1>Acompanhe sua obra</h1><p class="sub">Entre para ver as fotos da sua obra.</p><form class="pad">${campo("E-mail", "email", "email")}${campo("Senha", "senha", "password")}<button>Entrar</button></form>
      <a href="#/senha">Esqueci a minha senha</a><a class="btn sec" href="#/cadastro">Cadastrar</a>`;
  },
  async cadastro() {
    return `<h1>Criar conta</h1><form class="pad">${campo("Nome", "nome")}${campo("Telefone", "telefone", "tel")}${campo("E-mail", "email", "email")}${campo("Crie uma senha (mín. 6)", "senha", "password", 'required minlength="6"')}<button>Cadastrar</button></form>
      <p class="sub">Sua obra aparece depois que a FDCN vincular ela à sua conta.</p><a href="#/entrar">Já tenho conta</a>`;
  },
  async senha() { return `<h1>Esqueci a minha senha</h1><p class="sub">Informe seu e-mail para receber o link de nova senha.</p><form class="pad">${campo("E-mail", "email", "email")}<button>Enviar link</button></form><a href="#/entrar">Voltar para entrar</a>`; },
  async "nova-senha"() { return `<h1>Nova senha</h1><form class="pad">${campo("Nova senha (mín. 6)", "senha", "password", 'required minlength="6"')}<button>Salvar senha</button></form>`; },
  async obras() {
    if (!eu) return telas.entrar();
    const l = await DB.list("obras", { cliente_id: eu.id });
    const c = await Promise.all(l.map(async o => {
      const fotos = await Promise.all((await DB.list("fotos", { obra_id: o.id })).filter(f => f.tipo !== "video").map(f => DB.url("obras", f.path)));
      const i = ETAPAS.indexOf(o.etapa), fim = o.etapa === "Concluído";
      return `<section class="card pad"><h2>${esc(o.nome)}</h2><ul class="etapas">${ETAPAS.slice(0, -1).map((e, n) => `<li class="${fim || n < i ? "feita" : n === i ? "atual" : ""}">${e} · ${fim || n < i ? "concluída" : n === i ? "em andamento" : "a fazer"}</li>`).join("")}</ul>
        <strong>Fotos da obra</strong><div class="fotos">${fotos.map((u, n) => `<figure><a href="${esc(u)}" target="_blank"><img src="${esc(u)}" alt="Foto ${n + 1}"></a></figure>`).join("")}</div>${fotos.length ? "" : '<p class="sub">Ainda não há fotos.</p>'}
        <a class="btn sec" href="#/obra/${esc(o.id)}">Ver página da obra</a></section>`;
    }));
    return `<h1>Minhas obras</h1><p class="sub">Olá, ${esc(eu.nome)}.</p>${c.join("") || '<p>Nenhuma obra vinculada à sua conta ainda.</p>'}`;
  }
};
const depois = {
  visita: () => enviar(d => { window.open(U.zap(cfg.telefone, `Olá, gostaria de solicitar uma visita para orçamento.\nNome: ${d.nome}\nBairro: ${d.bairro}\nServiço: ${d.servico}\nMelhor horário: ${d.hora || "a combinar"}`), "_blank"); }),
  entrar: () => enviar(async d => { await DB.login(d.email, d.senha); location.hash = "#/obras"; render(); }),
  cadastro: () => enviar(async d => { if (await DB.signup(d)) location.hash = "#/obras"; else { U.aviso("Conta criada. Confirme pelo link enviado ao seu e-mail."); location.hash = "#/entrar"; } }),
  senha: () => enviar(async d => { await DB.reset(d.email); U.aviso("Se o e-mail estiver cadastrado, você receberá o link."); }),
  "nova-senha": () => enviar(async d => { await DB.newPassword(d.senha); U.aviso("Senha alterada."); location.hash = "#/obras"; })
};
let vez = 0;
async function render() {
  const n = ++vez;
  try {
    let [rota, id] = location.hash.replace(/^#\/?/, "").split("/"); if (!telas[rota]) rota = "";
    eu = await DB.user(); cfg = (await DB.list("config"))[0] || {};
    const html = await telas[rota](id); if (n !== vez) return;
    topo(rota === "obra" ? "" : rota); tela.innerHTML = html;
    tela.className = ["visita", "entrar", "cadastro", "senha", "nova-senha"].includes(rota) || (rota === "obras" && !eu) ? "estreito" : "";
    const acao = rota === "obras" && !eu ? "entrar" : rota; depois[acao]?.();
  } catch (e) { tela.innerHTML = `<p>Não foi possível carregar: ${esc(e.message)}</p>`; }
}
if (U.PRONTO) {
DB.onRecovery(() => { location.hash = "#/nova-senha"; });
addEventListener("hashchange", () => { scrollTo(0, 0); render(); });
render();
}
