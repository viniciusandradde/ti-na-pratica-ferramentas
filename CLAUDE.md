# CLAUDE.md — Ferramentas TI na Prática

Ferramentas das formações TI na Prática, como apps instaláveis (PWA) estáticos, sem servidor nem build. Leia o `README.md` antes de mudar qualquer coisa.

## Regras

- Responder em pt-BR, direto e curto, mostrando o que foi feito e conferido.
- Nunca fazer commit direto na `main` sem autorização do responsável (Vinicius Andrade). Um push na `main` publica no GitHub Pages.
- Repositório público: nenhum segredo, chave, dado de cliente, telefone ou endereço interno. Exemplos só com empresa fictícia, dita como fictícia (Distribuidora Porto Claro).
- Marca: "TI na Prática" sem ®. O logo é só o arquivo original (`assets/logo-ti-na-pratica.png`), sem redesenho nem troca de cor.
- A chave da IA é sempre do usuário e fica só no aparelho dele. Nunca embutir chave no código.
- O conteúdo segue a Metodologia VSA e as competências do TI na Prática, definidas no repositório `ti-na-pratica`. Método novo só com aprovação do responsável.

## Como trabalhar

- Teste local: `python3 -m http.server 8765` e Playwright, com o dispositivo `Pixel 7` emulado; Chromium já está instalado no ambiente.
- Conferência mínima: `node --check` em cada `.js`, nenhum erro no console, nada mais largo que a tela do celular e os dados continuando lá depois de recarregar.
- Ao mudar o app, suba `VERSAO` no `sw.js` e `VERSAO_APP` no `app.js`.
- Commits: `feat(mapa): …`, `fix(mapa): …`, `docs: …`, um assunto por commit.
