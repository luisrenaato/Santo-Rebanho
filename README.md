# 🐄 Santo Rebanho — Simulador 3D

Simulador educativo em primeira pessoa sobre reprodução bovina: o jogador conduz as missões de PIV, IATF e transferência de embriões dentro de uma fazenda 3D, do campo ao laboratório.

<a href="https://developer.mozilla.org/pt-BR/docs/Web/JavaScript"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" width="30" alt="JavaScript"></a> <a href="https://threejs.org"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/threejs/threejs-original.svg" width="30" alt="Three.js"></a> <a href="https://developer.mozilla.org/pt-BR/docs/Web/HTML"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" width="30" alt="HTML5"></a>

![Tela de abertura do Santo Rebanho](https://raw.githubusercontent.com/luisrenaato/Santo-Rebanho-/main/img/abertura.jpg)

_Tela de abertura do simulador._

## 📋 Sobre

O Santo Rebanho é um jogo/simulador 3D que roda no navegador e ensina, na prática, os processos de reprodução bovina assistida. O jogador entra na fazenda em primeira pessoa, com a mão de luva característica do trabalho no campo, e executa cada etapa do processo: escolher a doadora, aspirar os oócitos com ultrassom, maturar e fertilizar no laboratório, cultivar o embrião por sete dias e inovular a receptora.

As três missões seguem os protocolos reais de forma simplificada — o próprio jogo exibe o rótulo "Simulação simplificada" nas cenas — e cada uma termina com a explicação do que foi feito. O projeto está na **Fase B**: ganhou tela de carregamento, tratamento de falha de CDN e de WebGL, reuso do ambiente 3D entre etapas e uma versão anterior guardada em `backup/`.


---

## 🎮 As missões

| Missão | Objetivo | Etapas |
|---|---|---|
| Produzir um embrião (PIV) | Multiplicar a genética de uma doadora | Escolher a doadora, aspirar os oócitos (OPU), levar ao laboratório, maturar na estufa a 38,5 °C, fertilizar no microscópio, cultivar o embrião por 7 dias e inovular a receptora |
| Conduzir uma inseminação (IATF) | Inseminar o lote no momento certo | Definir o objetivo do lote, aplicar o implante hormonal no D0, sincronizar o ciclo até o D10, inseminar e confirmar a gestação por ultrassom |
| Preparar uma receptora (TE) | Preparar a fêmea que vai gestar o embrião | Escolher a receptora pela condição corporal e pelo ciclo, sincronizar até o D7, inovular o embrião e confirmar a prenhez por ultrassom |


---

## 🕹️ Controles

| Ação | Computador | Celular |
|---|---|---|
| Andar | WASD ou setas | Joystick na esquerda da tela |
| Correr | Shift | — |
| Olhar | Arrastar o mouse | Arrastar na tela |
| Interagir | E ou Espaço (segurar quando a instrução pedir) | Botão de ação na direita |

Uma seta azul sobre o alvo (e na borda da tela, quando ele está fora de vista) indica sempre o próximo passo, e as instruções aparecem em balões na tela.


---

## 🗂️ Estrutura do repositório

| Caminho | O que é |
|---|---|
| `index.html` | Página principal: abertura, seleção de missões e o motor 3D do cenário |
| `jogo.js` | Lógica do modo jogo: as três missões, as etapas, o estado e a interação em primeira pessoa |
| `luva.js` | A mão de luva do jogador (modelo e animação) |
| `jogo.css` | Interface do modo jogo |
| `img/abertura.jpg` | Foto da tela de abertura |
| `backup/index.v1-antes-da-fase-B.html` | Versão anterior do simulador, antes da Fase B |
| `santo-rebanho-3d/` | Versão 3D anterior do simulador, com seus próprios créditos |
| `LEIA-ME.txt` | Notas completas da Fase B: mudanças, pendências e créditos |


---

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" width="18"> JavaScript (puro) | Motor do jogo, missões e interações |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/threejs/threejs-original.svg" width="18"> Three.js (via CDN) | Cena 3D da fazenda, dos animais e do laboratório |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" width="18"> <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg" width="18"> HTML5 e CSS3 | Interface, telas e balões de instrução |
| <img src="https://cdn.jsdelivr.net/npm/simple-icons@v13/icons/googlefonts.svg" width="18"> Google Fonts | Fontes Miriam Libre (títulos) e Inter (texto) |


---

## 🚀 Como executar

1. Clone o repositório.
2. Abra o `index.html` no navegador, com internet (o Three.js vem de CDN, com reserva no jsDelivr).
3. Sem internet ou sem WebGL, a interface abre e as etapas continuam navegáveis, com um aviso no lugar do 3D.
4. Site: [Santo Rebanho](https://luisrenaato.github.io/Santo-Rebanho/)

---

## 👥 Créditos

Desenvolvimento com colaboração intensa de Anna Clara Diniz. Casa de madeira: "Wooden Barn House with Open Shed" (MeshCraft3DArt), conforme a licença do autor. Texturas: AmbientCG (CC0). Vaca: modelo fornecido pelo cliente, com as texturas originais do pacote.


---

## 📌 Status

Versão Fase B, em desenvolvimento ativo. Pendências registradas no projeto: validar tempos, temperaturas e protocolos com a equipe técnica e confirmar logotipo e cores oficiais da marca.
