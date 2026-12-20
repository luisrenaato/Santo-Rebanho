# Santo-Rebanho-
Simulador de gestão 
Link <https://luisrenaato.github.io/Santo-Rebanho-/>

Simulador 3D educacional da reprodução bovina: a pessoa percorre as etapas
de **PIV** (produção in vitro de embriões), **IATF** (inseminação artificial
em tempo fixo) e **TE** (transferência de embriões) tomando decisões em cada
fase — doadora, oócitos, sêmen, embrião e receptora — e vendo o resultado
na cena 3D.

Cola pra não confundir: **PIV cria, IATF insemina, TE transfere.**

## Como abrir

- **Online:** o link acima, direto no navegador, sem instalar nada.
- **Local:** abrir o `index.html` no navegador. É HTML, CSS e JavaScript
  puros, sem build e sem dependências pra instalar.

## Roteiro de apresentação (1 minuto)

1. **Problema (10s):** reprodução bovina é um processo em etapas que
   ninguém vê acontecendo — difícil de ensinar só com texto.
2. **Cena (25s):** abrir o simulador, girar a cena 3D e avançar uma etapa
   tomando a decisão que a tela pede.
3. **Leitura (15s):** mostrar o retorno imediato da escolha e os pontos
   de progresso das etapas.
4. **Limite honesto (10s):** é simulação educacional — ensina o fluxo e
   as decisões, não substitui protocolo veterinário nem dado de campo.

## Estrutura

- `index.html` — telas, textos das etapas e a cena.
- `jogo.css` — visual, temas claro/escuro e responsivo.
- `jogo.js` — lógica das etapas, decisões e retorno.
- `img/` — imagens de abertura.
- `santo-rebanho-3d/` — parte 3D do simulador.

## Acessibilidade

- Atributos `aria-label`, `aria-labelledby` e `aria-live` nas telas e
  retornos.
- Foco visível em botões e campos (`:focus-visible`).
- `prefers-reduced-motion` respeitado: animações desligam pra quem pede.
- Tema escuro automático (`prefers-color-scheme`) e manual.

## Limites honestos

- A paleta atual é **provisória**: aproximações sRGB dos Pantone 3005 C,
  298 C e 367 C citados na identidade — os HEX oficiais ainda precisam
  ser confirmados com a Santo Rebanho antes da versão final.
- Os números e resultados das etapas são de simulação educacional,
  não taxas reais de campo.
- Sem cadastro, sem conta e sem coleta de dados: roda tudo no navegador.

## Perguntas frequentes

- **Precisa instalar alguma coisa?** Não. Online pelo link acima ou
  abrindo o `index.html` local — HTML, CSS e JavaScript puros, sem build.
- **Qual a diferença entre PIV, IATF e TE?** PIV cria o embrião em
  laboratório (produção in vitro), IATF insemina a fêmea em tempo fixo
  e TE transfere o embrião pronto pra receptora. Cola: **PIV cria,
  IATF insemina, TE transfere.**
- **Os resultados são taxas reais de campo?** Não. São números de
  simulação educacional pra ensinar o fluxo e as decisões de cada
  etapa — não substituem protocolo veterinário nem dado de campo.
- **Precisa de cadastro?** Não. Sem conta e sem coleta de dados:
  roda tudo no navegador.
- **Funciona com movimento reduzido ou tema escuro?** Sim:
  `prefers-reduced-motion` desliga as animações e o tema escuro segue
  o sistema ou pode ser trocado manualmente.
- **E a acessibilidade?** Página em `lang="pt-BR"`, avisos da simulação
  em região `aria-live="polite"`, cena 3D com `role="img"` e
  `aria-label` explicando como girar/aproximar, diálogo final com
  `role="dialog"`/`aria-labelledby` e `prefers-reduced-motion`
  respeitado — tudo conferido no `index.html`. Limite honesto: a cena
  3D não tem descrição textual completa do que acontece nela e ainda
  não foi testada com usuário de leitor de tela.
- **Se eu fechar no meio, perco o progresso?** Não: a missão salva a
  tarefa atual e o estado da simulação no `localStorage` do próprio
  navegador (chave `santo-rebanho-progresso`, conferido em `jogo.js`),
  e o cartão da missão mostra "Continuar · tarefa X/N" ou
  "Concluída ✓". Nada é enviado pra servidor — limpar os dados do
  navegador apaga esse progresso.
- **Quais são os controles?** No teclado: WASD ou setas pra andar,
  arrastar pra olhar e E/Espaço pra interagir (segurar quando a
  tarefa pedir). No toque: joystick à esquerda, arrastar a tela pra
  olhar e botão de ação à direita — conferido no cabeçalho de
  `jogo.js`.
- **Funciona bem no celular com notch?** A página usa
  `viewport-fit=cover` e respeita as áreas seguras do aparelho
  (`env(safe-area-inset-top/bottom)`, conferido no `index.html`),
  pra conteúdo não ficar embaixo do notch nem da barra de gestos.
- **Precisa de internet pra abrir?** O simulador em si roda local,
  mas as fontes (Inter e Miriam Libre, via Google Fonts) carregam
  da internet — sem conexão, o navegador cai pras fontes do sistema
  e o jogo continua abrindo. Limite honesto: ainda não há
  `meta description`, `theme-color` nem favicon no `index.html`,
  então aba/compartilhamento mostram só o título
  "Santo Rebanho — Simulador 3D".
