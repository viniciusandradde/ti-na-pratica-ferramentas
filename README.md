# Ferramentas TI na Prática

Ferramentas para usar nas formações TI na Prática. Cada ferramenta é um app instalável (PWA): funciona no celular Android e no computador, guarda os dados no próprio aparelho e abre sem internet depois de instalada. Não há servidor nem banco de dados: o site é estático.

| Ferramenta | Pasta | O que faz |
|---|---|---|
| Mapa de Processo | `mapa-de-processo/` | mapeia um processo de ponta a ponta pela Metodologia VSA, cruza com os dados do sistema e mostra o antes × depois |

## Mapa de Processo

### O que tem

- **Pastas por empresa e setor.** Empresas → setores → mapeamentos. A busca procura em todas as empresas.
- **Onze etapas do método:**
  1. Processo e escopo
  2. Sintomas
  3. Mapa de ponta a ponta, com tempo de trabalho e de espera e a maior espera em destaque
  4. Onde trava
  5. Problema e causas
  6. O que vai para a máquina
  7. Prioridades (GUT)
  8. Linha de base
  9. Plano de ação (5W2H)
  10. Dados, riscos e dono
  11. Pendências
- **Versões e histórico.** Cada versão guarda o mapa inteiro e tem um tipo: "Como é hoje" (AS-IS), "Como deve ser" (TO-BE), "Como ficou" (depois de implantar) ou "Revisão". A tela "Antes × depois" compara duas versões: etapas, trabalho, espera, tempo total e maior espera. Restaurar uma versão guarda antes a versão de trabalho.
- **Dados do sistema.** Importa um CSV exportado do sistema ou do banco, com uma linha por movimentação (caso, etapa, data de início e, se houver, data de fim e responsável). O app reconhece as colunas sozinho e calcula no aparelho:
  - as etapas, com tempo de trabalho e de espera (mediana);
  - o tempo total (mediana e 9 em cada 10);
  - os caminhos mais comuns;
  - o que está só no sistema e o que está só no mapa do setor.

  Também monta o mapa com as etapas do sistema.
- **Fluxograma com raias (BPMN 2.0).** Desenhado com o bpmn-js (bpmn.io, licença MIT com a marca d'água visível), guardado dentro do app e funcionando sem internet.
  - Gerado a partir do mapa: tarefas, esperas nas setas, a maior espera em amarelo e o retrabalho como decisão com a seta de volta.
  - Raias por setor ou por responsável.
  - **Vincular outro setor:** você escolhe o setor, o processo dele, depois de qual etapa ele entra e se volta; o fluxo de ponta a ponta sai com cada setor na sua raia. Se o setor ainda não tem o processo, o app cria um mapeamento em branco lá.
  - Dá para ajustar o desenho à mão. Exporta `.bpmn` (abre no Bizagi e no Camunda Modeler), `.svg` e `.png`, e entra no relatório.
- **Logo do sistema.** Em Ajustes, troque o logo (PNG, JPG, SVG ou WebP) e escolha a faixa escura ou clara. O logo aparece no topo, no relatório, na impressão e no arquivo baixado, e vai no backup. O ícone do app instalado continua o do TI na Prática.
- **Análise com IA (OpenRouter).** Compara o "como é hoje" do setor com o que o sistema registra, aponta divergências e gargalos e propõe o TO-BE, com melhorias (GUT), indicadores, hipóteses para confirmar e riscos de LGPD. É sempre uma proposta: o app guarda a versão atual antes de aplicar o TO-BE.
- **Ditado por voz** em cada campo (Web Speech API, em pt-BR). Onde o navegador não oferece, o botão some e vale o microfone do teclado.
- **Relatório com o logo do TI na Prática:**
  - imprimir ou salvar em PDF pela impressão do aparelho;
  - compartilhar pelo menu do celular;
  - baixar em `.html` ou em `.md`.
- **Persistência e backup.** IndexedDB, com pedido de armazenamento persistente. O backup em `.json` leva empresas, setores, mapeamentos, versões e dados importados; a restauração mantém o que for mais novo no aparelho.

### IA: chave, modelos e dados

- **Chave:** cada pessoa usa a própria chave da OpenRouter, que fica só no aparelho e vai direto para a OpenRouter. O custo aparece depois de cada análise.
- **Modelo padrão:** Claude Haiku 5.5, escolhido pela comparação de 02/12/2026. As outras opções são Claude Sonnet 5.5, Gemini 3.1 Pro, DeepSeek V4 Pro, Nemotron 3 Ultra ou qualquer modelo da OpenRouter que aceite saída estruturada.
- **Comparação de 02/12/2026:** o mesmo pedido, com o exemplo fictício da Porto Claro e um CSV de 30 pedidos, foi mandado a seis modelos.

| Modelo | Completa | Números certos | Tempo | Custo | Observação |
|---|---|---|---|---|---|
| Claude Haiku 5.5 | sim | sim | 57 s | US$ 0,006 | a mais completa entre as baratas: 5 divergências, 4 gargalos, 7 melhorias e 5 indicadores |
| Claude Sonnet 5.5 | não (cortou em 12 mil tokens) | sim | 91 s | US$ 0,13 | a mais detalhada; o limite subiu para 32 mil |
| Gemini 3.1 Pro | sim | sim | 47 s | US$ 0,06 | escreveu sem acentos |
| DeepSeek V4 Pro | sim | sim | 136 s | US$ 0,013 | enxuta e lenta |
| Nemotron 3 Ultra | sim | sim no texto | 12 s | US$ 0,01 | escreveu 1.44 no lugar de 1440 minutos no TO-BE; noutro teste, trocou "superestima" por "subestima" |
| DeepSeek V4.1 Flash | não | não | 42 s | US$ 0,004 | resposta vazia; saiu da lista |

- **Dados enviados:** por padrão vão o mapa, o contexto escrito e o **resumo** calculado dos dados. As linhas do CSV não vão. A amostra de 50 linhas é opcional e sai com CPF, e-mail e telefone mascarados.

### Uso nas formações

- O mapa corresponde à competência **Diagnosticar** do TI na Prática: é a entrega dos níveis N2 (diagnóstico de uma página) e N3 (mapa do fluxo).
- Os grupos da trilha seguem a Metodologia VSA: Diagnosticar, Especificar e Desenhar.
- O método por trás de cada etapa está em `ti-na-pratica/08-templates/processos/mapa-de-processo/README.md`.

### Rodar e publicar

```bash
python3 -m http.server 8765    # abre em http://localhost:8765/
node --check mapa-de-processo/app.js
```

A publicação é pelo GitHub Pages (`.github/workflows/pages.yml`), a cada push na `main`. Antes, em **Settings → Pages**, escolha a origem **GitHub Actions**. Endereço: `https://viniciusandradde.github.io/ti-na-pratica-ferramentas/`.

Ao mudar qualquer arquivo do app, suba a versão `VERSAO` em `mapa-de-processo/sw.js` e `VERSAO_APP` em `app.js`. Assim os aparelhos instalados recebem o aviso "Há uma versão nova".

### Cuidados

- Os dados ficam no aparelho de quem usa. Sem backup, trocar de celular ou limpar os dados do navegador apaga tudo.
- Não importe dado pessoal desnecessário: nome de paciente, CPF, telefone.
- Em gravação ou aula, use a empresa fictícia e diga que ela é fictícia.
- "TI na Prática" vai sem ®. O logo é o arquivo original, só reduzido.
