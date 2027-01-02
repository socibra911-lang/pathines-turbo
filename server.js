const http = require("http");
const { Pool } = require("pg");

const PORT = process.env.PORT || 3000;
const CLIENT_ID = process.env.NUVEMSHOP_CLIENT_ID || "";
const CLIENT_SECRET = process.env.NUVEMSHOP_CLIENT_SECRET || "";
const DATABASE_URL = process.env.DATABASE_URL || "";

// Banco de verdade: as lojas instaladas ficam guardadas aqui,
// mesmo se o servidor reiniciar.
const banco = DATABASE_URL
  ? new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : null;

async function prepararBanco() {
  if (!banco) return;
  await banco.query(
    "CREATE TABLE IF NOT EXISTS instalacoes (" +
    "loja_id TEXT PRIMARY KEY, " +
    "access_token TEXT NOT NULL, " +
    "scope TEXT DEFAULT '', " +
    "instalado_em TIMESTAMPTZ DEFAULT now(), " +
    "atualizado_em TIMESTAMPTZ DEFAULT now())"
  );
    await banco.query(
    "CREATE TABLE IF NOT EXISTS configuracoes (" +
    "loja_id TEXT PRIMARY KEY, " +
    "frete_valor NUMERIC DEFAULT 150, " +
    "frete_regiao TEXT DEFAULT 'Brasil todo', " +
    "atualizado_em TIMESTAMPTZ DEFAULT now())"
  );
    await banco.query(
    "ALTER TABLE configuracoes " +
    "ADD COLUMN IF NOT EXISTS avaliacoes_dias INT DEFAULT 7, " +
    "ADD COLUMN IF NOT EXISTS avaliacoes_auto BOOLEAN DEFAULT true, " +
       "ADD COLUMN IF NOT EXISTS avaliacoes_fotos INT DEFAULT 5, " +
    "ADD COLUMN IF NOT EXISTS avaliacoes_email_ativo BOOLEAN DEFAULT true, " +
    "ADD COLUMN IF NOT EXISTS avaliacoes_cupom TEXT DEFAULT 'AVALIEI10', " +
      "ADD COLUMN IF NOT EXISTS frete_cor TEXT DEFAULT 'rosa'"
  );
    await banco.query(
    "ALTER TABLE configuracoes " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel1_valor NUMERIC DEFAULT 100, " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel1_nome TEXT DEFAULT 'Brinde surpresa', " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel2_valor NUMERIC DEFAULT 200, " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel2_nome TEXT DEFAULT 'Brinde especial', " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel3_valor NUMERIC DEFAULT 300, " +
    "ADD COLUMN IF NOT EXISTS brindes_nivel3_nome TEXT DEFAULT 'Brinde premium', " +
      "ADD COLUMN IF NOT EXISTS brindes_nivel1_opcao1 TEXT DEFAULT 'Meia esportiva', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel1_opcao2 TEXT DEFAULT 'Cadarço extra', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel1_opcao3 TEXT DEFAULT 'Adesivo da loja', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel2_opcao1 TEXT DEFAULT 'Squeeze 750ml', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel2_opcao2 TEXT DEFAULT 'Boné dry-fit', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel2_opcao3 TEXT DEFAULT 'Meia de compressão', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel3_opcao1 TEXT DEFAULT 'Mochila de treino', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel3_opcao2 TEXT DEFAULT 'Camiseta dry-fit', " +
"ADD COLUMN IF NOT EXISTS brindes_nivel3_opcao3 TEXT DEFAULT 'Kit recuperação'"
  );
    await banco.query(
    "ALTER TABLE configuracoes " +
    "ADD COLUMN IF NOT EXISTS urgencia_texto TEXT DEFAULT 'Restam poucas unidades', " +
    "ADD COLUMN IF NOT EXISTS urgencia_percentual INT DEFAULT 80, " +
    "ADD COLUMN IF NOT EXISTS urgencia_cor TEXT DEFAULT 'preto'"
  );
    await banco.query(
    "ALTER TABLE configuracoes " +
    "ADD COLUMN IF NOT EXISTS ia_ativa BOOLEAN DEFAULT false, " +
    "ADD COLUMN IF NOT EXISTS ia_nome TEXT DEFAULT 'I.A da loja', " +
    "ADD COLUMN IF NOT EXISTS ia_saudacao TEXT DEFAULT 'Ola! Como posso ajudar?', " +
        "ADD COLUMN IF NOT EXISTS ia_horario TEXT DEFAULT '24 horas', " +
       "ADD COLUMN IF NOT EXISTS ia_papel TEXT DEFAULT 'Bege oficial', " +
    "ADD COLUMN IF NOT EXISTS ia_cor_cabecalho TEXT DEFAULT '#0A5C4D', " +
    "ADD COLUMN IF NOT EXISTS ia_cor_papel TEXT DEFAULT '#DFF2DC', " +
    "ADD COLUMN IF NOT EXISTS ia_cor_cliente TEXT DEFAULT '#FFFFFF', " +
    "ADD COLUMN IF NOT EXISTS ia_cor_ia TEXT DEFAULT '#14713C', " +
       "ADD COLUMN IF NOT EXISTS ia_cor_microfone TEXT DEFAULT '#00A884', " +
       "ADD COLUMN IF NOT EXISTS ia_cantos INTEGER DEFAULT 10, " +
    "ADD COLUMN IF NOT EXISTS ia_modelo_aviso TEXT DEFAULT 'Cartão completo'"
  );
  console.log("Banco pronto");
}

async function guardarInstalacao(lojaId, token, scope) {
  await banco.query(
    "INSERT INTO instalacoes (loja_id, access_token, scope) VALUES ($1, $2, $3) " +
    "ON CONFLICT (loja_id) DO UPDATE SET access_token = $2, scope = $3, atualizado_em = now()",
    [lojaId, token, scope]
  );
}

async function contarLojas() {
  if (!banco) return 0;
  const resultado = await banco.query("SELECT COUNT(*)::int AS total FROM instalacoes");
  return resultado.rows[0].total;
}

async function guardarFrete(lojaId, valor, regiao, cor) {
  if (!banco) return;
  await banco.query(
    "INSERT INTO configuracoes (loja_id, frete_valor, frete_regiao, frete_cor) VALUES ($1, $2, $3, $4) " +
    "ON CONFLICT (loja_id) DO UPDATE SET frete_valor = $2, frete_regiao = $3, frete_cor = $4, atualizado_em = now()",
    [lojaId, valor, regiao, cor]
  );
}

async function lerFrete(lojaId) {
  if (!banco) return { valor: 150, regiao: "Brasil todo", cor: "rosa" };
  const resultado = await banco.query(
    "SELECT frete_valor, frete_regiao, frete_cor FROM configuracoes WHERE loja_id = $1",
    [lojaId]
  );
  if (!resultado.rows.length) return { valor: 150, regiao: "Brasil todo", cor: "rosa" };
  return { valor: Number(resultado.rows[0].frete_valor), regiao: resultado.rows[0].frete_regiao, cor: resultado.rows[0].frete_cor || "rosa" };
}
async function guardarAvaliacoes(lojaId, dias, auto, fotos, emailAtivo, cupom) {
  if (!banco) return;
  await banco.query(
    "INSERT INTO configuracoes (loja_id, avaliacoes_dias, avaliacoes_auto, avaliacoes_fotos, avaliacoes_email_ativo, avaliacoes_cupom) VALUES ($1, $2, $3, $4, $5, $6) " +
    "ON CONFLICT (loja_id) DO UPDATE SET avaliacoes_dias = $2, avaliacoes_auto = $3, avaliacoes_fotos = $4, avaliacoes_email_ativo = $5, avaliacoes_cupom = $6, atualizado_em = now()",
    [lojaId, dias, auto, fotos, emailAtivo, cupom]
  );
}

async function lerAvaliacoes(lojaId) {
  const padrao = { dias: 7, auto: true, fotos: 5, emailAtivo: true, cupom: "AVALIEI10" };
  if (!banco) return padrao;
  const resultado = await banco.query(
    "SELECT avaliacoes_dias, avaliacoes_auto, avaliacoes_fotos, avaliacoes_email_ativo, avaliacoes_cupom FROM configuracoes WHERE loja_id = $1",
    [lojaId]
  );
  if (!resultado.rows.length) return padrao;
  const linha = resultado.rows[0];
  return { dias: Number(linha.avaliacoes_dias), auto: linha.avaliacoes_auto, fotos: Number(linha.avaliacoes_fotos), emailAtivo: linha.avaliacoes_email_ativo !== false, cupom: linha.avaliacoes_cupom || "AVALIEI10" };
}
async function guardarBrindes(lojaId, nivel1Valor, nivel1Nome, nivel2Valor, nivel2Nome, nivel3Valor, nivel3Nome, nivel1Opcao1, nivel1Opcao2, nivel1Opcao3, nivel2Opcao1, nivel2Opcao2, nivel2Opcao3, nivel3Opcao1, nivel3Opcao2, nivel3Opcao3) {
  if (!banco) return;
  await banco.query(
    "INSERT INTO configuracoes (loja_id, brindes_nivel1_valor, brindes_nivel1_nome, brindes_nivel2_valor, brindes_nivel2_nome, brindes_nivel3_valor, brindes_nivel3_nome, brindes_nivel1_opcao1, brindes_nivel1_opcao2, brindes_nivel1_opcao3, brindes_nivel2_opcao1, brindes_nivel2_opcao2, brindes_nivel2_opcao3, brindes_nivel3_opcao1, brindes_nivel3_opcao2, brindes_nivel3_opcao3) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) " +
    "ON CONFLICT (loja_id) DO UPDATE SET brindes_nivel1_valor = $2, brindes_nivel1_nome = $3, brindes_nivel2_valor = $4, brindes_nivel2_nome = $5, brindes_nivel3_valor = $6, brindes_nivel3_nome = $7, brindes_nivel1_opcao1 = $8, brindes_nivel1_opcao2 = $9, brindes_nivel1_opcao3 = $10, brindes_nivel2_opcao1 = $11, brindes_nivel2_opcao2 = $12, brindes_nivel2_opcao3 = $13, brindes_nivel3_opcao1 = $14, brindes_nivel3_opcao2 = $15, brindes_nivel3_opcao3 = $16, atualizado_em = now()",
    [lojaId, nivel1Valor, nivel1Nome, nivel2Valor, nivel2Nome, nivel3Valor, nivel3Nome, nivel1Opcao1, nivel1Opcao2, nivel1Opcao3, nivel2Opcao1, nivel2Opcao2, nivel2Opcao3, nivel3Opcao1, nivel3Opcao2, nivel3Opcao3]
  );
}

async function lerBrindes(lojaId) {
  const padrao = { nivel1Valor: 100, nivel1Nome: "Brinde surpresa", nivel2Valor: 200, nivel2Nome: "Brinde especial", nivel3Valor: 300, nivel3Nome: "Brinde premium", nivel1Opcao1: "Meia esportiva", nivel1Opcao2: "Cadarço extra", nivel1Opcao3: "Adesivo da loja", nivel2Opcao1: "Squeeze 750ml", nivel2Opcao2: "Boné dry-fit", nivel2Opcao3: "Meia de compressão", nivel3Opcao1: "Mochila de treino", nivel3Opcao2: "Camiseta dry-fit", nivel3Opcao3: "Kit recuperação" };
  if (!banco) return padrao;
  const resultado = await banco.query(
    "SELECT brindes_nivel1_valor, brindes_nivel1_nome, brindes_nivel2_valor, brindes_nivel2_nome, brindes_nivel3_valor, brindes_nivel3_nome, brindes_nivel1_opcao1, brindes_nivel1_opcao2, brindes_nivel1_opcao3, brindes_nivel2_opcao1, brindes_nivel2_opcao2, brindes_nivel2_opcao3, brindes_nivel3_opcao1, brindes_nivel3_opcao2, brindes_nivel3_opcao3 FROM configuracoes WHERE loja_id = $1",
    [lojaId]
  );
  if (!resultado.rows.length) return padrao;
  const linha = resultado.rows[0];
  return { nivel1Valor: Number(linha.brindes_nivel1_valor), nivel1Nome: linha.brindes_nivel1_nome, nivel2Valor: Number(linha.brindes_nivel2_valor), nivel2Nome: linha.brindes_nivel2_nome, nivel3Valor: Number(linha.brindes_nivel3_valor), nivel3Nome: linha.brindes_nivel3_nome, nivel1Opcao1: linha.brindes_nivel1_opcao1 || padrao.nivel1Opcao1, nivel1Opcao2: linha.brindes_nivel1_opcao2 || padrao.nivel1Opcao2, nivel1Opcao3: linha.brindes_nivel1_opcao3 || padrao.nivel1Opcao3, nivel2Opcao1: linha.brindes_nivel2_opcao1 || padrao.nivel2Opcao1, nivel2Opcao2: linha.brindes_nivel2_opcao2 || padrao.nivel2Opcao2, nivel2Opcao3: linha.brindes_nivel2_opcao3 || padrao.nivel2Opcao3, nivel3Opcao1: linha.brindes_nivel3_opcao1 || padrao.nivel3Opcao1, nivel3Opcao2: linha.brindes_nivel3_opcao2 || padrao.nivel3Opcao2, nivel3Opcao3: linha.brindes_nivel3_opcao3 || padrao.nivel3Opcao3 };
}
async function guardarUrgencia(lojaId, texto, percentual, cor) {
  if (!banco) return;
  await banco.query(
    "INSERT INTO configuracoes (loja_id, urgencia_texto, urgencia_percentual, urgencia_cor) VALUES ($1, $2, $3, $4) " +
    "ON CONFLICT (loja_id) DO UPDATE SET urgencia_texto = $2, urgencia_percentual = $3, urgencia_cor = $4, atualizado_em = now()",
    [lojaId, texto, percentual, cor]
  );
}

async function lerUrgencia(lojaId) {
  const padrao = { texto: "Restam poucas unidades", percentual: 80, cor: "preto" };
  if (!banco) return padrao;
  const resultado = await banco.query(
    "SELECT urgencia_texto, urgencia_percentual, urgencia_cor FROM configuracoes WHERE loja_id = $1",
    [lojaId]
  );
  if (!resultado.rows.length) return padrao;
  const linha = resultado.rows[0];
  return { texto: linha.urgencia_texto, percentual: Number(linha.urgencia_percentual), cor: linha.urgencia_cor };
}
async function guardarIA(lojaId, ativa, nome, saudacao, horario, papel, corCabecalho, corPapel, corCliente, corIA, corMicrofone, cantos, modeloAviso) {
  if (!banco) return;
  await banco.query(
    "INSERT INTO configuracoes (loja_id, ia_ativa, ia_nome, ia_saudacao, ia_horario, ia_papel, ia_cor_cabecalho, ia_cor_papel, ia_cor_cliente, ia_cor_ia, ia_cor_microfone, ia_cantos, ia_modelo_aviso) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) " +
    "ON CONFLICT (loja_id) DO UPDATE SET ia_ativa = $2, ia_nome = $3, ia_saudacao = $4, ia_horario = $5, ia_papel = $6, ia_cor_cabecalho = $7, ia_cor_papel = $8, ia_cor_cliente = $9, ia_cor_ia = $10, ia_cor_microfone = $11, ia_cantos = $12, ia_modelo_aviso = $13, atualizado_em = now()",
    [lojaId, ativa, nome, saudacao, horario, papel, corCabecalho, corPapel, corCliente, corIA, corMicrofone, cantos, modeloAviso]
  );
}

async function lerIA(lojaId) {
  const padrao = { ativa: false, nome: "I.A da loja", saudacao: "Olá! Como posso ajudar?", horario: "24 horas", papel: "Bege oficial", corCabecalho: "#0A5C4D", corPapel: "#DFF2DC", corCliente: "#FFFFFF", corIA: "#14713C", corMicrofone: "#00A884", cantos: 10, modeloAviso: "Cartão completo" };
  if (!banco) return padrao;
  const resultado = await banco.query(
    "SELECT ia_ativa, ia_nome, ia_saudacao, ia_horario, ia_papel, ia_cor_cabecalho, ia_cor_papel, ia_cor_cliente, ia_cor_ia, ia_cor_microfone, ia_cantos, ia_modelo_aviso FROM configuracoes WHERE loja_id = $1",
    [lojaId]
  );
  if (!resultado.rows.length) return padrao;
  const linha = resultado.rows[0];
  return { ativa: linha.ia_ativa, nome: linha.ia_nome, saudacao: linha.ia_saudacao, horario: linha.ia_horario, papel: linha.ia_papel || "Bege oficial", corCabecalho: linha.ia_cor_cabecalho || "#0A5C4D", corPapel: linha.ia_cor_papel || "#DFF2DC", corCliente: linha.ia_cor_cliente || "#FFFFFF", corIA: linha.ia_cor_ia || "#14713C", corMicrofone: linha.ia_cor_microfone || "#00A884", cantos: linha.ia_cantos == null ? 10 : Number(linha.ia_cantos), modeloAviso: linha.ia_modelo_aviso || "Cartão completo" };
}
function pagina(titulo, texto, extra = "") {
     const nexo = (titulo === "Configuracao" || titulo === "Configuração" || titulo === "Pathines Turbo")
    ? "<script type='module'>" +
                               "import Nexo from 'https://cdn.jsdelivr.net/npm/@tiendanube/nexo/+esm';" +
      "const instancia = Nexo.create({ clientId: '" + process.env.NUVEMSHOP_CLIENT_ID + "' });" +
      "Nexo.connect(instancia).then(() => { Nexo.iAmReady(instancia); });" +
      "</script>"
    : "";
   return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'>" +
    "<meta name='viewport' content='width=device-width, initial-scale=1'>" +
    "<title>" + titulo + " - Pathines Turbo</title>" +
       "<style>body{font-family:Arial,sans-serif;margin:40px;color:#111;background:#f7f7f7}" +
    ".grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:24px}" +
       ".cartao{background:#fff;border:1px solid #e3e3e3;border-radius:6px;padding:18px;box-shadow:6px 8px 18px rgba(0,0,0,.10)}" +
    ".cartao h2{font-size:17px;margin:0 0 8px}.cartao p{font-size:14px;color:#555;margin:0 0 14px}" +
    ".botao{display:inline-block;background:#111;color:#fff;padding:8px 14px;border-radius:5px;font-size:14px;box-shadow:4px 5px 12px rgba(0,0,0,.18)}" +
    "input,select{box-sizing:border-box;border-radius:5px!important;box-shadow:3px 4px 10px rgba(0,0,0,.08)}" +
    ".cartao span,.cartao div{border-radius:5px!important}</style></head>" +
       "<body><h1>" + titulo + "</h1><p>" + texto + "</p>" +
    ((titulo === "Configuração" || titulo === "Configuracao") ? "<p><a class='botao' href='/'>← Voltar</a></p>" : "") +
    (titulo === "Pathines Turbo" ?
      "<div class='grade'>" +
         "<div class='cartao'><h2>Avaliações 5</h2><p>Reviews com fotos e vídeo dos clientes.</p><a class='botao' href='/avaliacoes'>Configurar</a></div>" +
      "<div class='cartao'><h2>Frete Grátis</h2><p>Barra de progresso até o frete grátis.</p><a class='botao' href='/frete'>Configurar</a></div>" +
      "<div class='cartao'><h2>Brindes no Carrinho</h2><p>Cliente escolhe o brinde por nível.</p><a class='botao' href='/brindes'>Configurar</a></div>" +
      "<div class='cartao'><h2>Urgência</h2><p>Barra de vendas estilo Mercado Livre.</p><a class='botao' href='/urgencia'>Configurar</a></div>" +
      "<div class='cartao'><h2>I.A no WhatsApp</h2><p>Atendimento automático para vender mais.</p><a class='botao' href='/ia'>Configurar</a></div>" +
      "</div>" : "") +
       extra + "<p><strong>Pathines Turbo</strong></p>" + nexo + "</body></html>";
}

async function trocarCodigo(code) {
  const resposta = await fetch("https://www.nuvemshop.com.br/apps/authorize/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: "authorization_code",
      code: code
    })
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok || !dados.access_token) {
    console.log("Falha na instalacao, status:", resposta.status);
    return null;
  }
  const lojaId = String(dados.user_id || dados.store_id || "");
  await guardarInstalacao(lojaId, dados.access_token, dados.scope || "");
  console.log("Loja instalada e guardada no banco:", lojaId);
  return lojaId;
}

const servidor = http.createServer(async (req, res) => {
  const endereco = new URL(req.url, "http://localhost");
  const url = endereco.pathname;
  const code = endereco.searchParams.get("code");

  if (url.startsWith("/webhooks/lgpd/")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }

  // Instalacao: a plataforma manda o lojista pra ca com o code na URL
  if (code && (url === "/instalacao" || url === "/configuracao" || url === "/")) {
    if (!CLIENT_ID || !CLIENT_SECRET || !banco) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(pagina("Instalacao", "Falta configurar as credenciais do app no servidor. Avise o suporte do Pathines Turbo."));
    }
    const lojaId = await trocarCodigo(code).catch((erro) => {
      console.log("Erro na instalacao:", erro.message);
      return null;
    });
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    if (lojaId) {
      return res.end(pagina("Instalado com sucesso", "Sua loja " + lojaId + " foi conectada ao Pathines Turbo. Pode voltar ao administrador da sua loja."));
    }
       return res.end(pagina("Instalação", "Não conseguimos concluir a instalação. Tente instalar novamente pelo painel da loja."));
  }

  if (url === "/configuracao") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
       return res.end(pagina("Configuração", "Configure o Pathines Turbo na sua loja."));
  }
     if (url === "/frete/salvar" && req.method === "POST") {
    let corpo = "";
    req.on("data", (pedaco) => { corpo += pedaco; });
    req.on("end", async () => {
      try {
        const dados = JSON.parse(corpo || "{}");
             await guardarFrete("3165483", Number(dados.valor) || 150, String(dados.regiao || "Brasil todo"), String(dados.cor || "rosa"));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (erro) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url === "/frete") {
    const frete = await lerFrete("3165483");
        const brindes = await lerBrindes("3165483");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(pagina("Configuração", "Frete Grátis + Brindes: barra única para o cliente.",
"<style>div{border-radius:6px}select,input,span[onclick]{border-radius:5px}div[style*=fdf2f8],span[style*=fdf2f8]{background:" + ({ rosa: "#fdf2f8", azul: "#eff6ff", verde: "#f0fdf4", laranja: "#fff7ed", preto: "#f5f5f5" }[frete.cor] || "#fdf2f8") + "!important}</style>" +
"<div class='cartao' style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Configuração do lojista</strong></p>" +
"<p style='margin:0 0 16px;color:#555;font-size:14px'>Vale para a barra única de frete grátis + brindes.</p>" +
"<p style='margin:0 0 8px'><strong>Frete grátis a partir de (R$)</strong></p>" +
"<input id='valor' type='number' value='" + frete.valor + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:5px;box-sizing:border-box'>" +
"<p style='margin:16px 0 8px'><strong>Região / estado</strong></p>" +
"<select id='regiao' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:5px'>" +
"<option value='Brasil todo'" + (frete.regiao === "Brasil todo" ? " selected" : "") + ">Todo o Brasil</option>" +
"<option value='Nordeste'" + (frete.regiao === "Nordeste" ? " selected" : "") + ">Nordeste</option>" +
"<option value='Bahia'" + (frete.regiao === "Bahia" ? " selected" : "") + ">Bahia</option></select>" +
                            "<p style='margin:16px 0 8px'><strong>Cor da barrinha</strong></p>" +
"<select id='cor' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:5px'>" +
"<option value='rosa'" + (frete.cor === "rosa" ? " selected" : "") + ">Rosa</option>" +
"<option value='azul'" + (frete.cor === "azul" ? " selected" : "") + ">Azul</option>" +
"<option value='verde'" + (frete.cor === "verde" ? " selected" : "") + ">Verde</option>" +
"<option value='laranja'" + (frete.cor === "laranja" ? " selected" : "") + ">Laranja</option>" +
"<option value='preto'" + (frete.cor === "preto" ? " selected" : "") + ">Preto</option></select>" +
"<p style='margin:12px 0 16px;color:#555;font-size:13px'>Você pode criar regras diferentes por estado: ex. R$ 99 para SP e R$ 149 para o restante do Brasil.</p>" +
"<p style='margin:0'><span class='botao' id='salvar' style='display:block;text-align:center;background:#2563eb;color:#fff;padding:14px;cursor:pointer;border-radius:5px;box-shadow:3px 4px 8px rgba(0,0,0,.15)'><strong>✓ Salvar configuração</strong></span></p>" +
"<p style='margin:20px 0 8px'><strong>Simular carrinho do cliente: R$ 69</strong></p>" +
"<div style='height:10px;background:#e5e5e5;border-radius:5px'><div style='width:23%;height:10px;background:#2563eb;border-radius:5px'></div></div></div>" +
"<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Como o cliente vê</strong></p>" +
"<p style='margin:0 0 16px;color:#555;font-size:14px'>Uma barra só: enche com o carrinho e mostra frete grátis e os 3 níveis de brinde.</p>" +
"<p style='margin:0 0 4px;font-size:16px'><strong>Faltam R$ " + Math.max(frete.valor - 69, 0) + " pra você ganhar FRETE GRÁTIS</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>E faltam R$ " + Math.max(frete.valor - 69, 0) + " para o brinde nível 1</p>" +
"<div style='height:12px;background:#e5e5e5;border-radius:5px'><div style='width:23%;height:12px;background:" + ({ rosa: "#ec4899", azul: "#2563eb", verde: "#16a34a", laranja: "#f97316", preto: "#111111" }[frete.cor] || "#ec4899") + ";border-radius:5px'></div></div>" +
"<p style='margin:8px 0 4px;font-size:14px'><strong>R$ 69 no carrinho</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:13px'>Frete grátis a partir de R$ " + frete.valor + " · " + (frete.regiao === "Brasil todo" ? "Todo o Brasil" : frete.regiao) + "</p>" +
"<p style='margin:0;font-size:13px'><span style='display:inline-block;border:1px solid #f9a8d4;background:#fdf2f8;padding:4px 10px;border-radius:5px;margin-right:6px'>Brinde 1: R$ " + frete.valor + "</span><span style='display:inline-block;border:1px solid #f9a8d4;background:#fdf2f8;padding:4px 10px;border-radius:5px;margin-right:6px'>Brinde 2: R$ " + (frete.valor + 100) + "</span><span style='display:inline-block;border:1px solid #f9a8d4;background:#fdf2f8;padding:4px 10px;border-radius:5px'>Brinde 3: R$ " + (frete.valor + 200) + "</span></p></div>" +
                            "<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Brinde nível 1</strong> <span style='color:#555;font-size:14px'>a partir de R$ " + brindes.nivel1Valor + "</span></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>Faltam R$ " + Math.max(brindes.nivel1Valor - 69, 0) + " · " + brindes.nivel1Nome + "</p>" +
        "<div style='display:flex;gap:8px'><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 1<br><strong>" + brindes.nivel1Opcao1 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 2<br><strong>" + brindes.nivel1Opcao2 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 3<br><strong>" + brindes.nivel1Opcao3 + "</strong></div></div></div>" +
"<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Brinde nível 2</strong> <span style='color:#555;font-size:14px'>a partir de R$ " + brindes.nivel2Valor + "</span></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>Faltam R$ " + Math.max(brindes.nivel2Valor - 69, 0) + " · " + brindes.nivel2Nome + "</p>" +
        "<div style='display:flex;gap:8px'><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 1<br><strong>" + brindes.nivel2Opcao1 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 2<br><strong>" + brindes.nivel2Opcao2 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 3<br><strong>" + brindes.nivel2Opcao3 + "</strong></div></div></div>" +
"<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Brinde nível 3</strong> <span style='color:#555;font-size:14px'>a partir de R$ " + brindes.nivel3Valor + "</span></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>Faltam R$ " + Math.max(brindes.nivel3Valor - 69, 0) + " · " + brindes.nivel3Nome + "</p>" +
        "<div style='display:flex;gap:8px'><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 1<br><strong>" + brindes.nivel3Opcao1 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 2<br><strong>" + brindes.nivel3Opcao2 + "</strong></div><div style='flex:1;border:1px solid #e5e5e5;background:#fdf2f8;padding:18px 6px;text-align:center;font-size:13px'>Foto 3<br><strong>" + brindes.nivel3Opcao3 + "</strong></div></div></div>" +
      "<script>document.getElementById('salvar').onclick = async () => {" +
      "const resposta = await fetch('/frete/salvar', { method: 'POST', headers: { 'Content-Type': 'application/json' }," +
     "body: JSON.stringify({ valor: document.getElementById('valor').value, regiao: document.getElementById('regiao').value, cor: document.getElementById('cor').value }) });" +
      "alert(resposta.ok ? 'Salvo com sucesso!' : 'Não consegui salvar, tenta de novo.'); };</script>"));
  }



   if (url === "/avaliacoes/salvar" && req.method === "POST") {
    let corpo = "";
    req.on("data", (pedaco) => { corpo += pedaco; });
    req.on("end", async () => {
      try {
        const dados = JSON.parse(corpo || "{}");
             await guardarAvaliacoes("3165483", Number(dados.dias) || 7, dados.auto === true, Number(dados.fotos) || 5, dados.emailAtivo !== false, String(dados.cupom || "AVALIEI10"));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (erro) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url === "/avaliacoes") {
    const avaliacoes = await lerAvaliacoes("3165483");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
       return res.end(pagina("Configuração", "Avaliações 5: reviews com fotos e vídeo dos clientes.",
                             "<style>div{border-radius:6px}select,input,span[onclick]{border-radius:5px}</style>" +
           "<div style='max-width:520px;border:1px solid #ddd;padding:16px;margin-bottom:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px;font-size:17px'><strong>E-mail automático</strong></p>" +
      "<p style='margin:0 0 12px;color:#555;font-size:14px'>7 dias após a compra, o cliente recebe o convite para avaliar com link direto — e também pelo <strong>WhatsApp 3 dias após a entrega</strong>.</p>" +
      "<select id='emailAtivo' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px;background:#e8f7ee'>" +
      "<option value='sim'" + (avaliacoes.emailAtivo ? " selected" : "") + ">Ativado</option>" +
      "<option value='nao'" + (!avaliacoes.emailAtivo ? " selected" : "") + ">Desativado</option></select></div>" +
      "<div style='max-width:520px;border:1px solid #ddd;padding:16px;margin-bottom:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px;font-size:17px'><strong>Cupom por avaliar</strong></p>" +
      "<p style='margin:0 0 12px;color:#555;font-size:14px'>Quem avalia ganha cupom na hora, direto na tela de agradecimento.</p>" +
      "<input id='cupom' value='" + avaliacoes.cupom + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'></div>" +
                             "<div style='max-width:520px;border:1px solid #bbf7d0;background:#f0fdf4;padding:16px;margin-bottom:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 8px;font-size:17px'><strong>Pedir avaliação pelo WhatsApp</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>3 dias após a entrega, o cliente recebe o pedido direto no WhatsApp.</p>" +
"<p style='margin:0 0 8px;font-size:14px'><strong>1.</strong> Cliente recebe a mensagem no WhatsApp</p>" +
"<p style='margin:0 0 8px;font-size:14px'><strong>2.</strong> Dá a nota de 1 a 5 e manda até 5 fotos + 1 vídeo</p>" +
"<p style='margin:0 0 12px;font-size:14px'><strong>3.</strong> Ganha o cupom na hora, direto na tela de agradecimento</p>" +
"<div style='background:#dcfce7;border:1px solid #86efac;padding:12px;margin-bottom:12px;font-size:14px'>Prévia da mensagem: Oi! Seu pedido chegou? Conta pra gente o que achou, dá sua nota de 1 a 5, manda até 5 fotos + 1 vídeo e ganhe o cupom <strong>" + avaliacoes.cupom + "</strong></div>" +
"<p style='margin:0 0 8px'><span onclick=\"alert('Configure o WhatsApp no Painel do Turbo.')\" style='display:inline-block;background:#16a34a;color:#fff;padding:10px 16px;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>Configurar o WhatsApp no Painel</span></p>" +
"<p style='margin:0;color:#555;font-size:13px'>Teste: o cupom da prévia é o mesmo do cartão Cupom por avaliar.</p></div>" +
      "<div class='cartao' style='max-width:520px'>" +
      "<p><strong>Dias depois da compra para pedir avaliação</strong></p>" +
      "<input id='dias' type='number' value='" + avaliacoes.dias + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
     "<p style='margin-top:16px'><strong>Aprovação automática</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>No manual, nenhuma avaliação aparece na loja antes de você aprovar.</p>" +
"<div style='display:flex;gap:4px;margin-bottom:12px'><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span></div>" +
"<select id='auto' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
"<option value='sim'" + (avaliacoes.auto ? " selected" : "") + ">Sim, aprovar 5 estrelas sozinho</option>" +
"<option value='nao'" + (!avaliacoes.auto ? " selected" : "") + ">Não, manual: eu aprovo uma por uma</option></select>" +
      "<p style='margin-top:16px'><strong>Quantidade de fotos pedidas</strong></p>" +
      "<input id='fotos' type='number' value='" + avaliacoes.fotos + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:20px'><strong>Como o cliente avalia</strong></p>" +
           "<div style='display:flex;align-items:center;gap:10px;margin-top:8px'><span style='width:86px;font-size:13px'>1 Ruim</span><div style='flex:1;height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:20%;height:6px;background:#111'></div></div></div>" +
      "<div style='display:flex;align-items:center;gap:10px;margin-top:8px'><span style='width:86px;font-size:13px'>2 Regular</span><div style='flex:1;height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:40%;height:6px;background:#111'></div></div></div>" +
      "<div style='display:flex;align-items:center;gap:10px;margin-top:8px'><span style='width:86px;font-size:13px'>3 Bom</span><div style='flex:1;height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:60%;height:6px;background:#111'></div></div></div>" +
      "<div style='display:flex;align-items:center;gap:10px;margin-top:8px'><span style='width:86px;font-size:13px'>4 Muito Bom</span><div style='flex:1;height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:80%;height:6px;background:#111'></div></div></div>" +
      "<div style='display:flex;align-items:center;gap:10px;margin-top:8px'><span style='width:86px;font-size:13px'>5 Ótimo</span><div style='flex:1;height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:100%;height:6px;background:#111'></div></div></div>" +
      "<p style='margin-top:20px'><span class='botao' id='salvar' style='cursor:pointer'>Salvar</span></p></div>" +
                             "<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 8px;font-size:17px'><strong>Resumo inteligente</strong></p>" +
"<p style='margin:0;font-size:34px'><strong>100%</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>dos clientes que avaliaram recomendam a sua loja.</p>" +
"<div style='display:flex;gap:4px;margin-bottom:12px'><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span><span style='flex:1;height:6px;background:#f97316'></span></div>" +
"<p style='margin:0;color:#555;font-size:13px'>Atualizado conforme as avaliações aprovadas entram na loja.</p></div>" +
                             "<div style='max-width:520px;border:1px solid #e5e5e5;background:#fff;padding:16px;margin-top:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
"<p style='margin:0 0 4px;font-size:17px'><strong>Moderação do lojista</strong></p>" +
"<p style='margin:0 0 12px;color:#555;font-size:14px'>Você decide o que aparece na loja.</p>" +
"<p style='margin:0 0 10px;font-size:14px'><strong>Mariana S.</strong> · 5 Ótimo · <span style='color:#16a34a'><strong>Aprovada</strong></span> <span onclick=\"alert('Responder a Mariana S.')\" style='display:inline-block;border:1px solid #ccc;padding:4px 10px;cursor:pointer;margin-left:8px'>Responder</span></p>" +
"<p style='margin:0 0 10px;font-size:14px'><strong>Carlos E.</strong> · 5 Ótimo · <span style='color:#16a34a'><strong>Aprovada</strong></span> <span onclick=\"alert('Responder a Carlos E.')\" style='display:inline-block;border:1px solid #ccc;padding:4px 10px;cursor:pointer;margin-left:8px'>Responder</span></p>" +
"<p style='margin:0 0 10px;font-size:14px'><strong>Juliana P.</strong> · 4 Muito Bom · <span style='color:#16a34a'><strong>Aprovada</strong></span> <span onclick=\"alert('Responder a Juliana P.')\" style='display:inline-block;border:1px solid #ccc;padding:4px 10px;cursor:pointer;margin-left:8px'>Responder</span></p>" +
"<p style='margin:0 0 10px;font-size:14px'><strong>Roberto A.</strong> · 5 Ótimo · <span style='color:#f97316'><strong>Pendente</strong></span> <span onclick=\"alert('Avaliação de Roberto A. aprovada!')\" style='display:inline-block;background:#16a34a;color:#fff;padding:4px 10px;cursor:pointer;margin-left:8px'>Aprovar</span> <span onclick=\"alert('Avaliação de Roberto A. rejeitada.')\" style='display:inline-block;border:1px solid #ccc;padding:4px 10px;cursor:pointer'>Rejeitar</span></p>" +
"<p style='margin:0;font-size:14px'><strong>Fernanda L.</strong> · 4 Muito Bom · <span style='color:#f97316'><strong>Pendente</strong></span> <span onclick=\"alert('Avaliação de Fernanda L. aprovada!')\" style='display:inline-block;background:#16a34a;color:#fff;padding:4px 10px;cursor:pointer;margin-left:8px'>Aprovar</span> <span onclick=\"alert('Avaliação de Fernanda L. rejeitada.')\" style='display:inline-block;border:1px solid #ccc;padding:4px 10px;cursor:pointer'>Rejeitar</span></p></div>" +
      "<script>document.getElementById('salvar').onclick = async () => {" +
      "const resposta = await fetch('/avaliacoes/salvar', { method: 'POST', headers: { 'Content-Type': 'application/json' }," +
      "body: JSON.stringify({ dias: document.getElementById('dias').value, auto: document.getElementById('auto').value === 'sim',fotos: document.getElementById('fotos').value, emailAtivo: document.getElementById('emailAtivo').value === 'sim', cupom: document.getElementById('cupom').value }) });" +
      "alert(resposta.ok ? 'Salvo com sucesso!' : 'Não consegui salvar, tenta de novo.'); };</script>"));
  }
  if (url === "/brindes/salvar" && req.method === "POST") {
    let corpo = "";
    req.on("data", (pedaco) => { corpo += pedaco; });
    req.on("end", async () => {
      try {
        const dados = JSON.parse(corpo || "{}");
              await guardarBrindes("3165483", Number(dados.nivel1Valor) || 100, String(dados.nivel1Nome || "Brinde surpresa"), Number(dados.nivel2Valor) || 200, String(dados.nivel2Nome || "Brinde especial"), Number(dados.nivel3Valor) || 300, String(dados.nivel3Nome || "Brinde premium"), String(dados.nivel1Opcao1 || "Meia esportiva"), String(dados.nivel1Opcao2 || "Cadarço extra"), String(dados.nivel1Opcao3 || "Adesivo da loja"), String(dados.nivel2Opcao1 || "Squeeze 750ml"), String(dados.nivel2Opcao2 || "Boné dry-fit"), String(dados.nivel2Opcao3 || "Meia de compressão"), String(dados.nivel3Opcao1 || "Mochila de treino"), String(dados.nivel3Opcao2 || "Camiseta dry-fit"), String(dados.nivel3Opcao3 || "Kit recuperação"));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (erro) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url === "/brindes") {
    const brindes = await lerBrindes("3165483");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
       return res.end(pagina("Configuração", "Brindes no Carrinho: cliente escolhe o brinde por nível.",
      "<div class='cartao' style='max-width:520px'>" +
      "<p><strong>Nível 1 - valor do carrinho (R$)</strong></p>" +
      "<input id='nivel1Valor' type='number' value='" + brindes.nivel1Valor + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:12px'><strong>Nível 1 - nome do brinde</strong></p>" +
      "<input id='nivel1Nome' type='text' value='" + brindes.nivel1Nome + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
                                     "<p style='margin-top:12px'><strong>Nível 1 - opção 1</strong></p>" +
        "<input id='nivel1Opcao1' type='text' value='" + brindes.nivel1Opcao1 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 1 - opção 2</strong></p>" +
        "<input id='nivel1Opcao2' type='text' value='" + brindes.nivel1Opcao2 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 1 - opção 3</strong></p>" +
        "<input id='nivel1Opcao3' type='text' value='" + brindes.nivel1Opcao3 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Nível 2 - valor do carrinho (R$)</strong></p>" +
      "<input id='nivel2Valor' type='number' value='" + brindes.nivel2Valor + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:12px'><strong>Nível 2 - nome do brinde</strong></p>" +
      "<input id='nivel2Nome' type='text' value='" + brindes.nivel2Nome + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
                                     "<p style='margin-top:12px'><strong>Nível 2 - opção 1</strong></p>" +
        "<input id='nivel2Opcao1' type='text' value='" + brindes.nivel2Opcao1 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 2 - opção 2</strong></p>" +
        "<input id='nivel2Opcao2' type='text' value='" + brindes.nivel2Opcao2 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 2 - opção 3</strong></p>" +
        "<input id='nivel2Opcao3' type='text' value='" + brindes.nivel2Opcao3 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Nível 3 - valor do carrinho (R$)</strong></p>" +
      "<input id='nivel3Valor' type='number' value='" + brindes.nivel3Valor + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:12px'><strong>Nível 3 - nome do brinde</strong></p>" +
      "<input id='nivel3Nome' type='text' value='" + brindes.nivel3Nome + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
                                     "<p style='margin-top:12px'><strong>Nível 3 - opção 1</strong></p>" +
        "<input id='nivel3Opcao1' type='text' value='" + brindes.nivel3Opcao1 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 3 - opção 2</strong></p>" +
        "<input id='nivel3Opcao2' type='text' value='" + brindes.nivel3Opcao2 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
        "<p style='margin-top:12px'><strong>Nível 3 - opção 3</strong></p>" +
        "<input id='nivel3Opcao3' type='text' value='" + brindes.nivel3Opcao3 + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:20px'><strong>Como o cliente vê</strong></p>" +
           "<p style='margin-top:12px'><strong>Nível 1</strong> - R$ " + brindes.nivel1Valor + " - " + brindes.nivel1Nome + "</p>" +
      "<p><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 1</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 2</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 3</span></p>" +
      "<p style='margin-top:16px'><strong>Nível 2</strong> - R$ " + brindes.nivel2Valor + " - " + brindes.nivel2Nome + "</p>" +
      "<p><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 1</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 2</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 3</span></p>" +
      "<p style='margin-top:16px'><strong>Nível 3</strong> - R$ " + brindes.nivel3Valor + " - " + brindes.nivel3Nome + "</p>" +
      "<p><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 1</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;margin-right:8px;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 2</span><span style='display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border:1px solid #ddd;font-size:12px;color:#888;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Foto 3</span></p>" +
      "<p style='margin-top:16px'><span class='botao'>QUERO MEU BRINDE</span></p>" +
      "<p style='margin-top:20px'><span class='botao' id='salvar' style='cursor:pointer'>Salvar</span></p></div>" +
      "<script>document.getElementById('salvar').onclick = async () => {" +
      "const resposta = await fetch('/brindes/salvar', { method: 'POST', headers: { 'Content-Type': 'application/json' }," +
              "body: JSON.stringify({ nivel1Valor: document.getElementById('nivel1Valor').value, nivel1Nome: document.getElementById('nivel1Nome').value, nivel2Valor: document.getElementById('nivel2Valor').value, nivel2Nome: document.getElementById('nivel2Nome').value, nivel3Valor: document.getElementById('nivel3Valor').value, nivel3Nome: document.getElementById('nivel3Nome').value, nivel1Opcao1: document.getElementById('nivel1Opcao1').value, nivel1Opcao2: document.getElementById('nivel1Opcao2').value, nivel1Opcao3: document.getElementById('nivel1Opcao3').value, nivel2Opcao1: document.getElementById('nivel2Opcao1').value, nivel2Opcao2: document.getElementById('nivel2Opcao2').value, nivel2Opcao3: document.getElementById('nivel2Opcao3').value, nivel3Opcao1: document.getElementById('nivel3Opcao1').value, nivel3Opcao2: document.getElementById('nivel3Opcao2').value, nivel3Opcao3: document.getElementById('nivel3Opcao3').value }) })};" +
      "alert(resposta.ok ? 'Salvo com sucesso!' : 'Não consegui salvar, tenta de novo.'); };</script>"));
  }
  if (url === "/urgencia/salvar" && req.method === "POST") {
    let corpo = "";
    req.on("data", (pedaco) => { corpo += pedaco; });
    req.on("end", async () => {
      try {
        const dados = JSON.parse(corpo || "{}");
        await guardarUrgencia("3165483", String(dados.texto || "Restam poucas unidades"), Number(dados.percentual) || 80, String(dados.cor || "preto"));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (erro) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url === "/urgencia") {
    const urgencia = await lerUrgencia("3165483");
       const corHex = urgencia.cor === "vermelho" ? "#d32f2f" : urgencia.cor === "verde" ? "#2e7d32" : urgencia.cor === "azul" ? "#1565c0" : urgencia.cor === "laranja" ? "#ef6c00" : "#111111";
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
            return res.end(pagina("Configuração", "Urgência: barra de vendas estilo marketplace.",
      "<div class='cartao' style='max-width:520px'>" +
      "<p><strong>Texto da barra</strong></p>" +
      "<input id='texto' type='text' value='" + urgencia.texto + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Percentual vendido</strong></p>" +
      "<input id='percentual' type='number' value='" + urgencia.percentual + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Cor da barra</strong></p>" +
      "<select id='cor' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
           "<option value='preto'" + (urgencia.cor === "preto" ? " selected" : "") + ">Preto</option>" +
      "<option value='vermelho'" + (urgencia.cor === "vermelho" ? " selected" : "") + ">Vermelho</option>" +
      "<option value='verde'" + (urgencia.cor === "verde" ? " selected" : "") + ">Verde</option>" +
      "<option value='azul'" + (urgencia.cor === "azul" ? " selected" : "") + ">Azul</option>" +
      "<option value='laranja'" + (urgencia.cor === "laranja" ? " selected" : "") + ">Laranja</option></select>" +
      "<p style='margin-top:20px'><strong>Como o cliente vê</strong></p>" +
      "<p>" + urgencia.texto + " - " + urgencia.percentual + "% vendido</p>" +
           "<div style='height:6px;background:#e5e5e5;box-shadow:3px 4px 8px rgba(0,0,0,.10)'><div style='width:" + urgencia.percentual + "%;height:6px;background:" + corHex + "'></div></div>" +
      "<p style='margin-top:20px'><span class='botao' id='salvar' style='cursor:pointer'>Salvar</span></p></div>" +
      "<script>document.getElementById('salvar').onclick = async () => {" +
      "const resposta = await fetch('/urgencia/salvar', { method: 'POST', headers: { 'Content-Type': 'application/json' }," +
      "body: JSON.stringify({ texto: document.getElementById('texto').value, percentual: document.getElementById('percentual').value, cor: document.getElementById('cor').value }) });" +
      "alert(resposta.ok ? 'Salvo com sucesso!' : 'Não consegui salvar, tenta de novo.'); };</script>"));
  }
   if (url === "/ia/salvar" && req.method === "POST") {
    let corpo = "";
    req.on("data", (pedaco) => { corpo += pedaco; });
    req.on("end", async () => {
      try {
        const dados = JSON.parse(corpo || "{}");
                             await guardarIA("3165483", dados.ativa === true, String(dados.nome || "I.A da loja"), String(dados.saudacao || "Olá! Como posso ajudar?"), String(dados.horario || "24 horas"), String(dados.papel || "Bege oficial"), String(dados.corCabecalho || "#0A5C4D"), String(dados.corPapel || "#DFF2DC"), String(dados.corCliente || "#FFFFFF"), String(dados.corIA || "#14713C"), String(dados.corMicrofone || "#00A884"),Math.max(0, Math.min(24, Number(dados.cantos == null ? 10 : dados.cantos))), String(dados.modeloAviso || "Cartão completo"));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (erro) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url === "/ia") {
    const ia = await lerIA("3165483");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
       return res.end(pagina("Configuração", "I.A no WhatsApp: atendimento automático para vender mais.",
      "<div class='cartao' style='max-width:520px'>" +
           "<div style='background:#f4fbf4;border:1px solid #cfe8cf;padding:14px;margin-bottom:18px;box-shadow:3px 4px 10px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px'><strong>Deixe do seu jeito</strong></p>" +
      "<p style='margin:0 0 6px;font-size:13px;color:#555'>🔒 Ajuste fino de cores, bordas e temas extras: plano <strong>Profissional</strong></p>" +
      "<p style='margin:0;font-size:13px;color:#555'>🔒 Temas salvos ilimitados: plano <strong>Turbo Total</strong></p></div>" +
      "<p><strong>Atendimento no WhatsApp</strong> <span style='display:inline-block;background:" + (ia.ativa ? "#00a884" : "#999") + ";color:#fff;padding:4px 10px;font-size:12px;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>" + (ia.ativa ? "LIGADO" : "DESLIGADO") + "</span></p>" +
      "<p><label style='display:flex;align-items:center;gap:10px;cursor:pointer'><input id='ativa' type='checkbox'" + (ia.ativa ? " checked" : "") + " style='width:24px;height:24px;accent-color:#00a884'> Ligar atendimento automático</label></p>" +
      "<p style='margin-top:16px'><strong>Nome no cabeçalho da conversa</strong></p>" +
      "<input id='nome' type='text' value='" + ia.nome + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Mensagem de saudação</strong></p>" +
      "<input id='saudacao' type='text' value='" + ia.saudacao + "' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<p style='margin-top:16px'><strong>Horário de atendimento</strong></p>" +
      "<select id='horario' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<option" + (ia.horario === "24 horas" ? " selected" : "") + ">24 horas</option>" +
           "<option" + (ia.horario === "Horário comercial" ? " selected" : "") + ">Horário comercial</option></select>" +
      "<p style='margin-top:16px'><strong>Papel de parede</strong></p>" +
      "<select id='papel' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<option" + (ia.papel === "Verde papel moeda" ? " selected" : "") + ">Verde papel moeda</option>" +
      "<option" + (ia.papel === "Azul papel moeda" ? " selected" : "") + ">Azul papel moeda</option>" +
      "<option" + (ia.papel === "Bege oficial" ? " selected" : "") + ">Bege oficial</option>" +
      "<option" + (ia.papel === "Areia clarinha" ? " selected" : "") + ">Areia clarinha</option>" +
      "<option" + (ia.papel === "Verde clarinho" ? " selected" : "") + ">Verde clarinho</option>" +
      "<option" + (ia.papel === "Bege clarinha" ? " selected" : "") + ">Bege clarinha</option>" +
      "<option" + (ia.papel === "Dourado clarinho" ? " selected" : "") + ">Dourado clarinho</option>" +
      "<option" + (ia.papel === "Amarelo mostarda" ? " selected" : "") + ">Amarelo mostarda</option>" +
      "<option" + (ia.papel === "Verde-azulado bolhas" ? " selected" : "") + ">Verde-azulado bolhas</option>" +
      "<option" + (ia.papel === "Azul hexágonos" ? " selected" : "") + ">Azul hexágonos</option>" +
      "<option" + (ia.papel === "Turquesa pontinhos" ? " selected" : "") + ">Turquesa pontinhos</option>" +
      "<option" + (ia.papel === "Azul trama fina" ? " selected" : "") + ">Azul trama fina</option>" +
      "<option" + (ia.papel === "Bege desenhos" ? " selected" : "") + ">Bege desenhos</option>" +
      "<option" + (ia.papel === "Verde tecnologia" ? " selected" : "") + ">Verde tecnologia</option>" +
      "<option" + (ia.papel === "Verde RPG" ? " selected" : "") + ">Verde RPG</option>" +
      "<option" + (ia.papel === "Escuro desenhos" ? " selected" : "") + ">Escuro desenhos</option>" +
      "<option" + (ia.papel === "Verde viagem" ? " selected" : "") + ">Verde viagem</option>" +
           "<option" + (ia.papel === "Petróleo desenhos" ? " selected" : "") + ">Petróleo desenhos</option></select>" +
      "<p style='margin-top:16px'><strong>Cores da conversa</strong></p>" +
      "<p style='display:flex;align-items:center;gap:10px;margin:8px 0'><input id='corCabecalho' type='color' value='" + ia.corCabecalho + "' style='width:52px;height:36px;border:1px solid #ccc;padding:2px;box-shadow:3px 4px 8px rgba(0,0,0,.10)'> Cabeçalho <span style='color:#555;font-size:13px'>" + ia.corCabecalho + "</span></p>" +
      "<p style='display:flex;align-items:center;gap:10px;margin:8px 0'><input id='corPapel' type='color' value='" + ia.corPapel + "' style='width:52px;height:36px;border:1px solid #ccc;padding:2px;box-shadow:3px 4px 8px rgba(0,0,0,.10)'> Papel de parede cor base <span style='color:#555;font-size:13px'>" + ia.corPapel + "</span></p>" +
      "<p style='display:flex;align-items:center;gap:10px;margin:8px 0'><input id='corCliente' type='color' value='" + ia.corCliente + "' style='width:52px;height:36px;border:1px solid #ccc;padding:2px;box-shadow:3px 4px 8px rgba(0,0,0,.10)'> Balão da cliente <span style='color:#555;font-size:13px'>" + ia.corCliente + "</span></p>" +
      "<p style='display:flex;align-items:center;gap:10px;margin:8px 0'><input id='corIA' type='color' value='" + ia.corIA + "' style='width:52px;height:36px;border:1px solid #ccc;padding:2px;box-shadow:3px 4px 8px rgba(0,0,0,.10)'> Balão da I.A <span style='color:#555;font-size:13px'>" + ia.corIA + "</span></p>" +
      "<p style='display:flex;align-items:center;gap:10px;margin:8px 0'><input id='corMicrofone' type='color' value='" + ia.corMicrofone + "' style='width:52px;height:36px;border:1px solid #ccc;padding:2px;box-shadow:3px 4px 8px rgba(0,0,0,.10)'> Botão do microfone <span style='color:#555;font-size:13px'>" + ia.corMicrofone + "</span></p>" +
           "<p style='margin-top:16px'><strong>Cantos da barra de mensagens: <span id='cantosValor'>" + ia.cantos + "px</span></strong></p>" +
      "<input id='cantos' type='range' min='0' max='24' step='1' value='" + ia.cantos + "' oninput='document.getElementById(\"cantosValor\").textContent=this.value+\"px\"' style='width:100%;accent-color:#00a884'>" +
      "<p style='margin-top:16px'><strong>Modelos prontos</strong></p>" +
      "<p style='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0'>" +
      "<button type='button' onclick='document.getElementById(\"papel\").value=\"Bege oficial\";document.getElementById(\"corCabecalho\").value=\"#0A5C4D\";document.getElementById(\"corPapel\").value=\"#DFF2DC\";document.getElementById(\"corCliente\").value=\"#FFFFFF\";document.getElementById(\"corIA\").value=\"#14713C\";document.getElementById(\"corMicrofone\").value=\"#00A884\";document.getElementById(\"cantos\").value=10;document.getElementById(\"cantosValor\").textContent=\"10px\"' style='padding:10px 12px;border:1px solid #ccc;background:#fff;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.10)'>Modelo do print</button>" +
      "<button type='button' onclick='document.getElementById(\"papel\").value=\"Azul papel moeda\";document.getElementById(\"corCabecalho\").value=\"#0B4F6C\";document.getElementById(\"corPapel\").value=\"#DCEFF7\";document.getElementById(\"corCliente\").value=\"#FFFFFF\";document.getElementById(\"corIA\").value=\"#1479A8\";document.getElementById(\"corMicrofone\").value=\"#00A8E8\";document.getElementById(\"cantos\").value=14;document.getElementById(\"cantosValor\").textContent=\"14px\"' style='padding:10px 12px;border:1px solid #ccc;background:#fff;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.10)'>Azul papel moeda</button>" +
      "<button type='button' onclick='document.getElementById(\"papel\").value=\"Escuro desenhos\";document.getElementById(\"corCabecalho\").value=\"#2B2B2B\";document.getElementById(\"corPapel\").value=\"#EEF2E6\";document.getElementById(\"corCliente\").value=\"#FFFFFF\";document.getElementById(\"corIA\").value=\"#5A7D2A\";document.getElementById(\"corMicrofone\").value=\"#AEEA00\";document.getElementById(\"cantos\").value=6;document.getElementById(\"cantosValor\").textContent=\"6px\"' style='padding:10px 12px;border:1px solid #ccc;background:#fff;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.10)'>Grafite e lima</button></p>" +
      "<p style='margin-top:14px'><span id='salvarCores' style='display:inline-block;background:#1565c0;color:#fff;padding:12px 16px;cursor:pointer;box-shadow:3px 4px 10px rgba(0,0,0,.15)'>Salvar cores e papel de parede</span></p>" +
      "<p style='margin-top:20px'><strong>Como o cliente vê</strong></p>" +
                "<div style='border:1px solid #ddd;box-shadow:4px 5px 12px rgba(0,0,0,.10)'>" +
      "<div style='background:" + ia.corCabecalho + ";color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 3px 8px rgba(0,0,0,.15)'><strong>" + ia.nome + "</strong><span style='background:rgba(255,255,255,.18);padding:3px 8px;font-size:11px;letter-spacing:1px'>WHATSAPP</span></div>" +
      "<div style='background:" + ia.corPapel + ";padding:16px 14px'>" +
      "<p style='margin:0 0 12px'><span style='display:inline-block;background:" + ia.corCabecalho + ";color:#fff;padding:6px 10px;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>✦</span> <strong style='font-size:13px'>I.A atendendo agora</strong> <span style='font-size:12px;color:#555'>" + ia.papel + "</span></p>" +
      "<div style='background:" + ia.corCliente + ";padding:10px 12px;max-width:82%;box-shadow:3px 4px 8px rgba(0,0,0,.10);font-size:14px;margin-bottom:10px'>Oi! Vocês têm esse produto no tamanho M?</div>" +
      "<div style='background:" + ia.corIA + ";color:#fff;padding:10px 12px;max-width:82%;margin-left:auto;box-shadow:3px 4px 8px rgba(0,0,0,.12);font-size:14px;margin-bottom:10px'>" + ia.saudacao + "</div>" +
      "<div style='background:#fff;padding:10px 12px;max-width:82%;margin-left:auto;box-shadow:3px 4px 8px rgba(0,0,0,.10);font-size:13px;margin-bottom:14px'><strong style='font-size:11px;letter-spacing:1px;color:" + ia.corCabecalho + "'>I.A ENVIOU DO CATÁLOGO</strong><br>Produto do catálogo<br><span style='color:#555'>Foto, preço e tamanhos do cadastro</span></div>" +
      "<div style='display:flex;gap:8px;align-items:center'><div style='flex:1;background:#fff;padding:11px 14px;border-radius:" + ia.cantos + "px;box-shadow:3px 4px 8px rgba(0,0,0,.10);color:#777;font-size:14px'>Mensagem</div><span style='display:inline-flex;width:42px;height:42px;border-radius:50%;background:" + ia.corMicrofone + ";color:#fff;align-items:center;justify-content:center;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>🎤</span></div>" +
      "</div></div>" +
           "<div style='margin-top:28px;border-top:2px solid #eee;padding-top:20px'>" +
      "<p style='display:flex;gap:8px;margin:0 0 16px'><span style='background:#111;color:#fff;padding:9px 14px;font-weight:bold;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>I.A Vendas</span><span style='background:#fff;border:1px solid #ccc;padding:9px 14px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>Atendimento WhatsApp</span></p>" +
      "<p style='margin:0 0 8px;font-size:20px'><strong>A I.A olhando a sua loja</strong></p>" +
      "<p style='margin:0 0 16px;color:#555;font-size:14px'>Não é só gerar texto: é a I.A apontando onde a loja está perdendo venda, e já trazendo a ação pronta pra aprovar.</p>" +
      "<p style='margin:0 0 8px;font-size:12px;letter-spacing:1px'><strong>MODELO DO AVISO DO CUPOM</strong></p>" +
      "<select id='modeloAviso' style='width:100%;padding:10px;border:1px solid #ccc;border-radius:4px'>" +
      "<option" + (ia.modeloAviso === "Cartão completo" ? " selected" : "") + ">Cartão completo</option>" +
      "<option" + (ia.modeloAviso === "Faixa direta" ? " selected" : "") + ">Faixa direta</option>" +
      "<option" + (ia.modeloAviso === "Destaque com número" ? " selected" : "") + ">Destaque com número</option></select></div>" +
           "<div id='cartaoCarrinho' style='margin-top:20px;border:1px solid #ddd;padding:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#6d28d9'><strong>CARRINHO ABANDONADO</strong></p>" +
      "<p style='margin:0 0 8px;font-size:17px'><strong>12 pessoas abandonaram este vestido hoje</strong></p>" +
      "<p style='margin:0 0 8px;color:#555;font-size:14px'>A I.A já preparou um cupom de <strong>10%</strong> válido por <strong>24h</strong> pra trazer elas de volta.</p>" +
      "<p style='margin:0 0 14px;color:#555;font-size:14px'>Potencial de recuperação: <strong>R$ 1.140</strong></p>" +
      "<p style='margin:0;display:flex;gap:8px;flex-wrap:wrap'><span id='enviarCupom' style='background:#6d28d9;color:#fff;padding:10px 14px;font-weight:bold;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>Enviar cupom para as 12</span><span id='cupomAgoraNao' style='background:#fff;border:1px solid #ccc;padding:10px 14px;cursor:pointer'>Agora não</span></p></div>" +
           "<div id='cartaoProdutoParado' style='margin-top:16px;border:1px solid #ddd;padding:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#6d28d9'><strong>PRODUTO PARADO</strong></p>" +
      "<p style='margin:0 0 8px;font-size:17px'><strong>Um produto está há 30 dias sem vender</strong></p>" +
      "<p style='margin:0 0 8px;color:#555;font-size:14px'>A I.A já preparou uma nova descrição e uma promoção pra você só aprovar.</p>" +
      "<p style='margin:0 0 14px;color:#555;font-size:14px'><strong>Sem custo de anúncio</strong></p>" +
      "<p style='margin:0;display:flex;gap:8px;flex-wrap:wrap'><span id='verDescricao' style='background:#6d28d9;color:#fff;padding:10px 14px;font-weight:bold;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>Ver nova descrição</span><span id='produtoAgoraNao' style='background:#fff;border:1px solid #ccc;padding:10px 14px;cursor:pointer'>Agora não</span></p></div>" +
           "<div id='cartaoCombinacao' style='margin-top:16px;border:1px solid #ddd;padding:16px;box-shadow:3px 4px 8px rgba(0,0,0,.08)'>" +
      "<p style='margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#6d28d9'><strong>COMBINAÇÃO QUE VENDE</strong></p>" +
      "<p style='margin:0 0 8px;font-size:17px'><strong>Quem leva o vestido, leva junto um acessório</strong></p>" +
      "<p style='margin:0 0 8px;color:#555;font-size:14px'>A I.A quer sugerir essa combinação no carrinho, na hora certa da compra.</p>" +
      "<p style='margin:0 0 14px;color:#555;font-size:14px'><strong>Ticket médio maior sem desconto</strong></p>" +
      "<p style='margin:0;display:flex;gap:8px;flex-wrap:wrap'><span id='ativarCombinacao' style='background:#6d28d9;color:#fff;padding:10px 14px;font-weight:bold;cursor:pointer;box-shadow:3px 4px 8px rgba(0,0,0,.15)'>Ativar combinação</span><span id='combinacaoAgoraNao' style='background:#fff;border:1px solid #ccc;padding:10px 14px;cursor:pointer'>Agora não</span></p></div>" +
      "<p style='margin-top:20px'><span class='botao' id='salvar' style='cursor:pointer'>Salvar</span></p>" +
          "<script>document.getElementById('enviarCupom').onclick = () => alert('Cupom de 10% preparado para as 12 pessoas. Válido por 24h.'); document.getElementById('cupomAgoraNao').onclick = () => document.getElementById('cartaoCarrinho').style.display = 'none';document.getElementById('verDescricao').onclick = () => alert('Nova descrição preparada pela I.A, pronta pra você aprovar.'); document.getElementById('produtoAgoraNao').onclick = () => document.getElementById('cartaoProdutoParado').style.display = 'none';document.getElementById('ativarCombinacao').onclick = () => alert('Combinação ativada! A I.A vai sugerir o acessório no carrinho.'); document.getElementById('combinacaoAgoraNao').onclick = () => document.getElementById('cartaoCombinacao').style.display = 'none'; document.getElementById('salvarCores').onclick = () => document.getElementById('salvar').click();    document.getElementById('salvar').onclick = async () => {" +
      "const resposta = await fetch('/ia/salvar', { method: 'POST', headers: { 'Content-Type': 'application/json' }," +
      "body: JSON.stringify({ ativa: document.getElementById('ativa').checked, nome: document.getElementById('nome').value, saudacao: document.getElementById('saudacao').value, horario: document.getElementById('horario').value, papel: document.getElementById('papel').value, corCabecalho: document.getElementById('corCabecalho').value, corPapel: document.getElementById('corPapel').value, corCliente: document.getElementById('corCliente').value, corIA: document.getElementById('corIA').value, corMicrofone: document.getElementById('corMicrofone').value,cantos: Number(document.getElementById('cantos').value), modeloAviso: document.getElementById('modeloAviso').value }) });" +
      "alert(resposta.ok ? 'Salvo com sucesso!' : 'Não consegui salvar, tenta de novo.'); };</script>"));
  }
if (url === "/privacidade") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(pagina("Privacidade", "Respeitamos seus dados e seguimos a LGPD."));
  }

  if (url === "/suporte") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(pagina("Suporte", "Precisa de ajuda? Fale com a gente pelo e-mail de suporte."));
  }

  if (url === "/health") {
    let lojas = 0;
    let bancoOk = false;
    try {
      lojas = await contarLojas();
      bancoOk = Boolean(banco);
    } catch (erro) {
      console.log("Erro no banco:", erro.message);
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      ok: true,
      app: "pathines-turbo",
      instalacao_configurada: Boolean(CLIENT_ID && CLIENT_SECRET),
      banco_configurado: bancoOk,
      lojas_instaladas: lojas
    }));
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
   res.end(pagina("Pathines Turbo", "Avaliações, frete grátis, brindes, urgência e I.A no WhatsApp para vender mais."));
});

prepararBanco().catch((erro) => {
  console.log("Erro ao preparar o banco:", erro.message);
});

servidor.listen(PORT, "0.0.0.0", () => {
  console.log("Pathines Turbo rodando na porta " + PORT);
});
