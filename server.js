const http = require("http");

const PORT = process.env.PORT || 3000;

function pagina(titulo, texto) {
  return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'>" +
    "<meta name='viewport' content='width=device-width, initial-scale=1'>" +
    "<title>" + titulo + " - Pathines Turbo</title></head>" +
    "<body style='font-family:Arial,sans-serif;margin:40px;color:#111'>" +
    "<h1>" + titulo + "</h1><p>" + texto + "</p>" +
    "<p><strong>Pathines Turbo</strong></p></body></html>";
}

const servidor = http.createServer((req, res) => {
  const url = req.url.split("?")[0];

  if (url.startsWith("/webhooks/lgpd/")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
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
    return res.end(JSON.stringify({ ok: true, app: "pathines-turbo" }));
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(pagina("Pathines Turbo", "Avaliacoes, frete gratis, brindes, urgencia e I.A no WhatsApp para vender mais."));
});

servidor.listen(PORT, () => {
  console.log("Pathines Turbo rodando na porta " + PORT);
});
