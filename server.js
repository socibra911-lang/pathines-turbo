const http = require("http");

const PORT = process.env.PORT || 3000;
const CLIENT_ID = process.env.NUVEMSHOP_CLIENT_ID || "";
const CLIENT_SECRET = process.env.NUVEMSHOP_CLIENT_SECRET || "";

// Instalacoes guardadas na memoria por enquanto (teste).
// Na proxima etapa a gente guarda num banco de verdade.
const instalacoes = new Map();

function pagina(titulo, texto) {
  return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'>" +
    "<meta name='viewport' content='width=device-width, initial-scale=1'>" +
    "<title>" + titulo + " - Pathines Turbo</title></head>" +
    "<body style='font-family:Arial,sans-serif;margin:40px;color:#111'>" +
    "<h1>" + titulo + "</h1><p>" + texto + "</p>" +
    "<p><strong>Pathines Turbo</strong></p></body></html>";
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
  instalacoes.set(lojaId, {
    access_token: dados.access_token,
    scope: dados.scope || "",
    instalado_em: new Date().toISOString()
  });
  console.log("Loja instalada:", lojaId);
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
    if (!CLIENT_ID || !CLIENT_SECRET) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(pagina("Instalacao", "Falta configurar as credenciais do app no servidor. Avise o suporte do Pathines Turbo."));
    }
    const lojaId = await trocarCodigo(code);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    if (lojaId) {
          return res.end(pagina("Instalado com sucesso", "Sua loja " + lojaId + " foi conectada ao Pathines Turbo. Pode voltar ao administrador da sua loja."));
    }
        return res.end(pagina("Instalacao", "Nao conseguimos concluir a instalacao. Tente instalar novamente pelo administrador da sua loja."));
  }

  if (url === "/configuracao") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(pagina("Configuracao", "Configure o Pathines Turbo na sua loja."));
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
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      ok: true,
      app: "pathines-turbo",
      instalacao_configurada: Boolean(CLIENT_ID && CLIENT_SECRET),
      lojas_instaladas: instalacoes.size
    }));
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(pagina("Pathines Turbo", "Avaliacoes, frete gratis, brindes, urgencia e I.A no WhatsApp para vender mais."));
});

servidor.listen(PORT, "0.0.0.0", () => {
  console.log("Pathines Turbo rodando na porta " + PORT);
});
