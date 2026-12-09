# Santo Rebanho: guia do projeto para colaboradores

Este guia é para quem vai mexer no código. Ele explica como o jogo está organizado, onde fica cada coisa e o que precisa de cuidado. A apresentação geral (missões, controles e créditos) está no [README.md](README.md). O histórico detalhado das mudanças está no [LEIA-ME.txt](LEIA-ME.txt).

- **Site publicado:** https://luisrenaato.github.io/Santo-Rebanho-/ (GitHub Pages, branch `main`)
- **Repositório:** https://github.com/luisrenaato/Santo-Rebanho-

---

## 1. Como rodar e publicar

1. Clone o repositório e abra o `index.html` no navegador. Não há build, npm nem servidor obrigatório. O three.js (r128) vem por CDN.
2. Para testar no celular, use o link do GitHub Pages. Ele é atualizado alguns minutos depois de cada push na `main`.
3. O progresso de cada missão fica salvo no `localStorage`, na chave `santo-rebanho-progresso`. Para recomeçar do zero, apague essa chave ou use "Reiniciar" no diálogo que aparece ao abrir uma missão em andamento.

> **Versão dos arquivos:** o `index.html` carrega `jogo.js`, `jogo.css` e `luva.js` com `?v=AAAAMMDD` no final do endereço. Ao publicar mudanças nesses arquivos, troque esse número (nos três lugares). Assim o navegador baixa a versão nova em vez de usar a antiga guardada.

> Antes de dar push, faça `git pull`. Mais de uma pessoa trabalha nos mesmos arquivos, sobretudo no `jogo.js`.

---

## 2. Arquivos

| Arquivo | O que tem | Cuidados |
|---|---|---|
| `index.html` | Abertura, seleção de missões, diálogo continuar/reiniciar e o **motor 3D**: renderizador, céu, chão do pasto, grama, árvores, celeiro, modelo da vaca (embutido em base64) e funções globais | Tem cerca de 4 MB por causa dos modelos embutidos. Edite com busca, nunca reformate o arquivo inteiro |
| `jogo.js` | O jogo em primeira pessoa: missões, tarefas, curral, laboratório, itens, mão, controles, tela cheia e salvamento | É uma IIFE; o que precisa ser visto de fora vai para `window` |
| `luva.js` | `window.LUVA`: malha da luva com 16 ossos (skinning) | Hoje só a mão direita é usada, com a luva branca |
| `jogo.css` | Interface do jogo: balões, botões, joystick e diálogos | Há blocos separados para celular em pé e deitado |
| `img/` | Foto da abertura | |
| `backup/`, `santo-rebanho-3d/` | Versões antigas, só para consulta | Não são carregadas pelo jogo |

---

## 3. Como o jogo funciona

### Missões e tarefas

As missões ficam no objeto `MIS`, no topo do `jogo.js`: `piv`, `iatf` e `te`. Cada missão tem uma lista de tarefas:

```js
{w:'lab', act:'pick', item:'pipeta', txt:'Pegue a pipeta com o sêmen', sub:'Ela está na caixa térmica da bancada...'}
```

| Campo | Significado |
|---|---|
| `w` | Cenário: `'campo'` (curral) ou `'lab'`. Se omitido, herda o da tarefa anterior |
| `act` | Tipo de ação: `choice` (escolher uma placa), `pick` (pegar um item), `go` (ir até um lugar), `use`, `hold` (segurar o botão), `temp` (ajustar a estufa), `micro` (cena de microscópio), `days` (calendário) |
| `tgt` | Chave do alvo em `OBJ` (ex.: `'incubadora'`, `'rear'`, `'porta'`) |
| `item` | Para `pick`: o item que vai para a mão (`sonda`, `tubo`, `pipeta`, `palheta`, `implante`, `aplicador`, `transdutor`) |
| `txt` / `sub` | Título e explicação do balão de instrução |
| `ok` | Mensagem curta ao concluir |

O fluxo passa por `goTask(i)`, que troca de cenário quando `w` muda, posiciona a seta e mostra o balão. A ação do jogador chama `done()`, que salva o progresso e avança.

### Alvos de interação (`OBJ`)

Tudo que o jogador pode tocar é registrado em `OBJ` ao montar o cenário:

```js
OBJ['item:pipeta'] = {o: caixaTermica, r: 1.8, h: .45};  // o = objeto 3D, r = alcance em metros, h = altura da seta
```

Um item pegável precisa estar no próprio `o` ou num **filho direto** de `o` com `userData.item`. Ao pegar, o jogo remove esse filho da cena e chama `holdItem(kind)`.

### Itens na mão

`item(kind)` monta cada objeto. `holdItem(kind)` coloca o item entre o polegar e o indicador da luva, com posição, rotação e escala por item na tabela `HOLD`. **Ao criar um item novo, adicione uma entrada em `HOLD`.** Sem ela, o item usa o ajuste da sonda e pode ficar escondido dentro da palma.

### Cores

O motor trata as cores hexadecimais como lineares. Por isso, depois de montar um grupo, chame `lin(grupo)`, que converte as cores dos materiais de sRGB. Materiais com textura (`map`), `MeshBasicMaterial` ou com `userData.lin = 1` são ignorados. Não use arrays de materiais num mesmo mesh: o `lin()` não os aceita.

### Colisão

- `B = [xMin, xMax, zMin, zMax]`: limites por onde o jogador pode andar.
- `rects`: retângulos bloqueados `[x0, x1, z0, z1]`. `fence()` já adiciona os da cerca.
- `circles`: obstáculos redondos.

---

## 4. Mapa dos cenários

As unidades estão em metros; o eixo y aponta para cima.

### Curral (`buildField` e `curral`)

| Elemento | Onde |
|---|---|
| Área do curral | `CUR` = x −7,6 a 6,5; z −7,9 a 9,6 |
| Cobertura com piso de concreto | `ROOF` = x −4,7 a 1,5; z −2,9 a 3,7 |
| Tronco de contenção | `TRC` = (−2,6; −0,6). A vaca escolhida fica nele |
| Curral de espera | De x −0,6 (`PEN.x0`) até 6,5, de z −7,9 até −3,4 (`PEN.z1`) |
| Baias | `PENB` (limites) e `PENC` (centros): três baias com divisórias de tubo |
| Placas de identificação | Chapas de aço (`metalSign`) presas à frente de tubos de cada baia |
| Placa da marca | Centro da faixa azul na frente da cobertura |
| Prédio do laboratório | `labBuilding`, centrado em (9; 4). A porta fica em z 4 |
| Jogador ao entrar | (0,3; 7,4) |

**Pisos:** o pasto do `index.html` está 3 cm abaixo do zero. A terra batida (y 0,012) contorna a laje de concreto (y 0,016) sem passar por baixo dela. Não empilhe planos de chão no mesmo lugar: o chão do pasto é um disco gigante e a disputa de profundidade fazia uma cunha marrom "andar" junto com o jogador.

### Laboratório (`buildLab`)

| Elemento | Onde |
|---|---|
| Sala | 8 × 7 m, pé-direito 3,1 m. Parede azul-acinzentada com lambri azul-petróleo até 1 m, para contrastar com a luva branca |
| Janela | Parede x = −4, vão de vidro real com paisagem pintada atrás (`landT`) |
| Bancada | Fundo da sala (z ≈ −3,1): estante de tubos, caixa térmica com a pipeta, microscópio, caixa térmica com a palheta (após o cultivo) e estufa |
| Porta de saída | Parede x = 4, z 1,9: madeira com batente grafite, visor, barra antipânico e placa "SAÍDA" |
| Ar-condicionado e câmera | Split na parede direita; câmera dome no canto do teto |
| Jogador ao entrar | (0; 2,4) |

### Funções de cenário reutilizáveis (no `jogo.js`)

| Função | Para que serve |
|---|---|
| `fence(par, mt, x0, z0, x1, z1, 'wood' \| 'pipe')` | Cerca de réguas ou de tubos. Os mourões são instanciados para pesar menos |
| `tronco(par, x, z)` | Tronco de contenção completo |
| `metalSign(texto, par, x, y, z, ry, largura)` | Placa de aço escovado com texto (devolve o mesh da face, útil para `OBJ`) |
| `thermoBox(par, x, y, z, ry, kind)` | Caixa térmica aberta, com o item `kind` dentro |
| `nicePlant(par, x, y, z, escala, corDoVaso)` | Planta de vaso com folhas desenhadas |
| `acUnit`, `domeCam`, `bulletCam` | Ar-condicionado split e câmeras de segurança |
| `makeCow(x, z, ry, magra, brinco)` | Vaca Nelore com brinco (cor e número próprios para cada animal) |
| `canvasTex(w, h, desenho)` | Textura desenhada em canvas. É o padrão do projeto: sem imagens externas e sem pixelado |

### Vacas Nelore

O modelo da vaca é o do cliente (embutido no `index.html`, em `CW`), adaptado ao carregar:
- `nelore(g)` no `index.html` remove os chifres (duas peças soltas da malha), levanta um cupim pequeno (de vaca) sobre a cernelha, solta a barbela sob o pescoço e deixa as orelhas caídas e maiores (`EARA` é o ângulo de queda; `earPt` reposiciona os brincos). Também pinta as cores de cada região por vértice: focinho e cascos pretos, olhos com contorno escuro, orelhas cinza por fora e rosadas por dentro, vassoura da cauda preta e pescoço levemente acinzentado.
- `cowTex()` no `jogo.js` repinta a textura malhada original em branco-gelo, mantendo o relevo do pelo; as cores por vértice são multiplicadas por ela.

Todas as vacas usam a mesma geometria e a mesma animação.

### Tela de missões (vitrine 3D)

Na tela "Escolha sua missão", o canvas do jogo é movido para o topo (no computador, para a coluna da direita) e mostra a cena real: o curral com o lote Nelore e a câmera passeando devagar (`menuScene` e `menuTick` no `jogo.js`; a troca do canvas fica em `view()` no `index.html`). A posição da câmera está em `MCAM`. Sem WebGL, a foto `img/abertura.jpg` continua no lugar. Cada cartão mostra "Jogar", "Continuar" ou "Jogar novamente" conforme o progresso salvo.

---

## 5. Celular

- **Campo de visão:** `walkFov()` garante pelo menos 70° na horizontal quando a tela é estreita (celular em pé), com ângulo vertical base de 52° no celular e 48° no computador. O modo microscópio volta aos 42° originais (`FOV0`).
- **Joystick:** fica 64 px acima da borda inferior, para o polegar não cair na área de girar a câmera.
- **Luva:** em telas de toque, `addSleeve()` dá à luva um cano longo que sai pela borda da tela (sem corte visível no punho), e a mão fica um pouco mais baixa e 6% maior. No computador a mão não muda.

- **Tela cheia:** botão no topo. Com o celular deitado, o primeiro toque na cena já expande. No iPhone, o Safari não permite tela cheia em sites; o botão explica como adicionar à Tela de Início.
- **Balões compactos:** em telas até 760 px de largura ou 500 px de altura (bloco `@media` no `jogo.css`).
- **Desempenho:** em telas de toque, a grama do `index.html` usa 55% da quantidade. Ao acrescentar objetos, prefira poucas malhas, `InstancedMesh` para repetições e texturas em canvas pequenas (256–512 px).

---

## 6. Convenções

- Textos do jogo em português, curtos e no imperativo ("Pegue…", "Segure…"). O `sub` diz onde está o alvo.
- Cores da marca: azul `#0077c8`, ciano `#41b6e6`, verde-limão `#a4d65e` e azul-marinho `#0b2b45` para textos. Os HEX oficiais ainda precisam ser confirmados com a Santo Rebanho.
- Comentários curtos em português, explicando **o que** a peça é no mundo real (ex.: "pescoceira", "porteira guilhotina").
- Commits em português, descrevendo o que mudou para quem joga.

---

## 7. Pendências conhecidas

- Validar com a equipe técnica os tempos, as temperaturas, a progressão das células por dia e os protocolos.
- Confirmar logotipo oficial, cores da marca e licenças (fontes, modelo da casa e da vaca).
- O céu com shader (`skyEnv`) fica preto em navegadores sem GPU (renderização por software). Nos aparelhos comuns funciona normalmente.
