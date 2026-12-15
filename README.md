# 🐄 Santo Rebanho — Simulador 3D

Simulador educativo em primeira pessoa sobre reprodução bovina: o jogador conduz as missões de PIV, IATF e transferência de embriões dentro de uma fazenda 3D, do campo ao laboratório.

<a href="https://developer.mozilla.org/pt-BR/docs/Web/JavaScript"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" width="30" alt="JavaScript"></a> <a href="https://threejs.org"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/threejs/threejs-original.svg" width="30" alt="Three.js"></a> <a href="https://developer.mozilla.org/pt-BR/docs/Web/HTML"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" width="30" alt="HTML5"></a>

![Tela de abertura do Santo Rebanho](https://raw.githubusercontent.com/luisrenaato/Santo-Rebanho-/main/img/abertura.jpg)

_Tela de abertura do simulador._

## 📋 Sobre

O Santo Rebanho é um jogo/simulador 3D que roda no navegador e ensina, na prática, os processos de reprodução bovina assistida. O jogador entra na fazenda em primeira pessoa, com a mão de luva característica do trabalho no campo, e executa cada etapa do processo: escolher a doadora, aspirar os oócitos com ultrassom, maturar e fertilizar no laboratório, cultivar o embrião por sete dias e inovular a receptora.

As três missões seguem os protocolos reais de forma simplificada (o próprio jogo exibe o rótulo "Simulação simplificada" nas cenas) e cada uma termina com a explicação do que foi feito, uma nota de 1 a 3 estrelas e um certificado para compartilhar.

Ao tocar em **Vamos começar**, o jogador escolhe entre **Treinar** (as três missões) e **Minha fazenda**, que aparece como "Em breve".


---

## ✨ Novidades da versão MVP

- Visual: céu e luz de dia, texturas fotográficas no chão, pasto, concreto e pedras, grama mais densa com trevos, árvores mais cheias, pelagem das vacas mais natural, lírios-da-paz e relógio de parede no laboratório, janela com a vista real do lado de fora.
- Estrelas por missão com explicação de cada erro, recorde de tempo e certificado compartilhável.
- Sons, partículas de comemoração nas cores da marca e botão de silenciar.
- Curral com piso de tábuas de madeira e terra só nas baias dos animais, com tufos de capim.
- Mais leve: árvores e grama desenhadas só quando aparecem na tela e resolução que se ajusta no PC, sem perder qualidade; no celular a imagem fica sempre nítida.
- Laboratório com porta no centro e janelas dos dois lados que mostram o curral de verdade, e entrada e saída livres a qualquer momento.
- Calendários (protocolo da IATF e ciclo da receptora na TE) no centro da tela, com fundo desfocado.
- Microscópio com aceleração 2x e um curral para cada animal da missão.
- Correções: personagem que continuava andando sozinho, botão Voltar no meio da animação, joystick mais baixo no celular e abertura das missões mais rápida.


---

## 🎮 As missões

| Missão | Objetivo | Etapas |
|---|---|---|
| Produzir um embrião (PIV) | Multiplicar a genética de uma doadora | Escolher a doadora, aspirar os oócitos (OPU), levar ao laboratório, maturar na estufa a 38,5 °C, fertilizar no microscópio, cultivar o embrião por 7 dias e inovular a receptora |
| Conduzir uma inseminação (IATF) | Inseminar o lote no momento certo | Definir o objetivo do lote, aplicar o implante hormonal no D0, escolher no calendário do protocolo o dia da inseminação (D10), inseminar e confirmar a gestação por ultrassom |
| Preparar uma receptora (TE) | Preparar a fêmea que vai gestar o embrião | Escolher a receptora pela condição corporal e pelo ciclo, marcar no calendário do ciclo o dia da transferência (D7), inovular o embrião e confirmar a prenhez por ultrassom |


---

## ⭐ Estrelas

Toda missão concluída vale de 1 a 3 estrelas. A regra é a mesma nas três: **3 estrelas menos 1 por erro técnico, com mínimo de 1**. Quando o jogador erra, o jogo explica na hora o que estava errado.

| Missão | O que conta como erro técnico |
|---|---|
| PIV | Ajustar a estufa numa temperatura diferente de 38,5 °C |
| IATF | Confirmar no calendário um dia de inseminação diferente do D10 |
| TE | Escolher uma receptora inadequada (condição corporal ou ciclo errados) ou marcar no calendário um dia de transferência diferente do D7 |

| Resultado | Estrelas |
|---|---|
| Nenhum erro | ⭐⭐⭐ |
| 1 erro | ⭐⭐ |
| 2 erros ou mais | ⭐ |

O tempo **não tira estrela**: ele fica salvo como recorde pessoal de cada missão ("Novo recorde de tempo!"). As estrelas e o recorde aparecem nos cartões da tela de missões e no certificado, que pode ser baixado em PNG ou compartilhado pelo celular.


---

## 🕹️ Controles

| Ação | Computador | Celular |
|---|---|---|
| Andar | WASD ou setas | Joystick na esquerda da tela |
| Correr | Shift | — |
| Olhar | Arrastar o mouse | Arrastar na tela |
| Interagir | E ou Espaço (segurar quando a instrução pedir) | Botão de ação na direita |
| Acelerar o microscópio (2x) | Segurar na faixa da direita da tela | Segurar na faixa da direita da tela |
| Calendários (IATF e TE) | Botões − e + e Confirmar (Esc fecha) | Botões − e + e Confirmar |
| Som | Botão de som no canto da tela | Botão de som no canto da tela |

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
| `texturas/` | Texturas fotográficas (céu, terra, pasto, concreto, pedra, grama, trevo, folhagem do lírio-da-paz e mostrador do relógio) |
| `backup/index.v1-antes-da-fase-B.html` | Versão anterior do simulador, antes da Fase B |
| `santo-rebanho-3d/` | Versão 3D anterior do simulador, com seus próprios créditos |
| `LEIA-ME.txt` | Notas completas: mudanças de cada versão, pendências e créditos |
| `LEIA-ME-MELHORIAS-V12.txt` | Notas das melhorias visuais (texturas, grama, laboratório, céu e vacas) |


---

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" width="18"> JavaScript (puro) | Motor do jogo, missões e interações |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/threejs/threejs-original.svg" width="18"> Three.js (via CDN) | Cena 3D da fazenda, dos animais e do laboratório |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" width="18"> <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg" width="18"> HTML5 e CSS3 | Interface, telas e balões de instrução |
| Web Audio API | Sons do jogo, gerados no próprio navegador (sem arquivos de áudio) |
| <img src="https://cdn.jsdelivr.net/npm/simple-icons@v13/icons/googlefonts.svg" width="18"> Google Fonts | Fontes Miriam Libre (títulos) e Inter (texto) |


---

## 🚀 Como executar

1. Clone o repositório.
2. Rode um servidor local na pasta (por exemplo `python -m http.server`) e abra `http://localhost:8000` com internet (o Three.js vem de CDN, com reserva no jsDelivr). Abrindo o `index.html` direto pelo arquivo, as texturas fotográficas podem não carregar e o jogo usa as texturas de reserva.
3. Sem internet ou sem WebGL, a interface abre e as etapas continuam navegáveis, com um aviso no lugar do 3D.
4. Site: [Santo Rebanho](https://luisrenaato.github.io/Santo-Rebanho/)

---

## 👥 Créditos

Desenvolvimento com colaboração intensa de Anna Clara Diniz. Casa de madeira: "Wooden Barn House with Open Shed" (MeshCraft3DArt), conforme a licença do autor. Texturas: AmbientCG (CC0). Vaca: modelo fornecido pelo cliente, com as texturas originais do pacote.


---

## 📌 Status

Versão MVP (dezembro de 2026), em desenvolvimento ativo. Pendências registradas no projeto: validar tempos, temperaturas e protocolos com a equipe técnica e confirmar logotipo e cores oficiais da marca.
