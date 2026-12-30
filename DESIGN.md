---
name: planner
description: Contrato visual do planner, com módulos Profissional e Acadêmico
source: doc/design-system/tokens.css
color:
  $type: color
  bg: { $value: "#0f0e15", $extensions: { mode.light: "#e9e8f0" } }
  surface: { $value: "#1a1923", $extensions: { mode.light: "#fbfafd" } }
  surface-raised: { $value: "#242330", $extensions: { mode.light: "#f1f0f7" } }
  surface-sunken: { $value: "#13121a", $extensions: { mode.light: "#ffffff" } }
  line: { $value: "#2f2d3d", $extensions: { mode.light: "#d8d6e3" } }
  control-line: { $value: "#77738b", $extensions: { mode.light: "#7d798f" } }
  text: { $value: "#f4f2f8", $extensions: { mode.light: "#1b1926" } }
  text-soft: { $value: "#b9b5c7", $extensions: { mode.light: "#555168" } }
  text-disabled: { $value: "#716d83", $extensions: { mode.light: "#8b879b" } }
  focus: { $value: "#ffffff", $extensions: { mode.light: "#1b1926" } }
  focus-gap: { $value: "#0f0e15", $extensions: { mode.light: "#ffffff" } }
  backdrop: { $value: "#08070cb3", $extensions: { mode.light: "#1b192699" } }
  professional: { $value: "#f2bc72", $extensions: { mode.light: "#7f4a06" } }
  professional-on: { $value: "#2a1903", $extensions: { mode.light: "#ffffff" } }
  professional-soft: { $value: "#3a2c1b", $extensions: { mode.light: "#f6e3c8" } }
  academic: { $value: "#86d3c1", $extensions: { mode.light: "#0d6457" } }
  academic-on: { $value: "#052620", $extensions: { mode.light: "#ffffff" } }
  academic-soft: { $value: "#1b3530", $extensions: { mode.light: "#cde9e2" } }
  success: { $value: "#9cd9a9", $extensions: { mode.light: "#23633a" } }
  success-soft: { $value: "#1d3125", $extensions: { mode.light: "#d9eedd" } }
  warning: { $value: "#efd37c", $extensions: { mode.light: "#6c5200" } }
  warning-soft: { $value: "#353019", $extensions: { mode.light: "#f5e9bd" } }
  danger: { $value: "#ffa79f", $extensions: { mode.light: "#a02a2a" } }
  danger-soft: { $value: "#3d2022", $extensions: { mode.light: "#fadedb" } }
  recurring-tint: { $value: "{hue.indigo.tint}" }
  recurring-fill: { $value: "{hue.indigo.fill}" }
  recurring-ink: { $value: "{hue.indigo.ink}" }
  oneoff-tint: { $value: "{hue.clay.tint}" }
  oneoff-fill: { $value: "{hue.clay.fill}" }
  oneoff-ink: { $value: "{hue.clay.ink}" }
hue:
  $type: color
  indigo:
    tint: { $value: "#21203a", $extensions: { mode.light: "#ececfa" } }
    fill: { $value: "#3d3c70", $extensions: { mode.light: "#d2d4f6" } }
    ink: { $value: "#bcbffc", $extensions: { mode.light: "#3e3f99" } }
  sky:
    tint: { $value: "#182733", $extensions: { mode.light: "#e5f0f8" } }
    fill: { $value: "#254b67", $extensions: { mode.light: "#c3dff2" } }
    ink: { $value: "#a3d0f3", $extensions: { mode.light: "#1b527b" } }
  moss:
    tint: { $value: "#1d2a21", $extensions: { mode.light: "#e7f1e8" } }
    fill: { $value: "#304e39", $extensions: { mode.light: "#c8e3cc" } }
    ink: { $value: "#abdab2", $extensions: { mode.light: "#275b35" } }
  rose:
    tint: { $value: "#2f1e27", $extensions: { mode.light: "#faeaf0" } }
    fill: { $value: "#69394f", $extensions: { mode.light: "#f5cddb" } }
    ink: { $value: "#f6b6cb", $extensions: { mode.light: "#892c51" } }
  clay:
    tint: { $value: "#302120", $extensions: { mode.light: "#faece6" } }
    fill: { $value: "#663a30", $extensions: { mode.light: "#f6d1c4" } }
    ink: { $value: "#f7bda8", $extensions: { mode.light: "#87371d" } }
  plum:
    tint: { $value: "#2a1e31", $extensions: { mode.light: "#f4eaf8" } }
    fill: { $value: "#573b68", $extensions: { mode.light: "#e5cdef" } }
    ink: { $value: "#ddb7ec", $extensions: { mode.light: "#6a3184" } }
scene:
  $type: color
  day:
    sky: { $value: "#5a9ad4" }
    ink: { $value: "#0b1a29" }
  afternoon:
    sky: { $value: "#37306e" }
    ink: { $value: "#ffffff" }
  night:
    sky: { $value: "#0a0f1e" }
    ink: { $value: "#ffffff" }
  window-lit: { $value: "#ffcf87" }
  window-dark: { $value: "#1c1a33" }
  window-frame: { $value: "#f3e3d3" }
font:
  $type: fontFamily
  display: { $value: ["Noto Serif Display", "Bodoni 72", "Didot", "Georgia", "serif"] }
  body: { $value: ["Hanken Grotesk", "Segoe UI", "system-ui", "sans-serif"] }
weight:
  $type: fontWeight
  regular: { $value: 400 }
  medium: { $value: 500 }
  strong: { $value: 650 }
text:
  $type: dimension
  xs: { $value: "0.8125rem" }
  sm: { $value: "0.875rem" }
  md: { $value: "1rem" }
  lg: { $value: "1.375rem" }
  xl: { $value: "1.75rem" }
  "2xl": { $value: "clamp(2.125rem, 1.6rem + 2.2vw, 3.25rem)" }
  "3xl": { $value: "clamp(4.5rem, 3.6rem + 3.6vw, 6.5rem)" }
leading:
  $type: number
  tight: { $value: 1.1 }
  snug: { $value: 1.3 }
  body: { $value: 1.5 }
space:
  $type: dimension
  "1": { $value: "0.25rem" }
  "2": { $value: "0.5rem" }
  "3": { $value: "0.75rem" }
  "4": { $value: "1rem" }
  "5": { $value: "1.25rem" }
  "6": { $value: "1.5rem" }
  "8": { $value: "2rem" }
  "10": { $value: "2.5rem" }
radius:
  $type: dimension
  xs: { $value: "0.375rem" }
  sm: { $value: "0.625rem" }
  md: { $value: "0.875rem" }
  lg: { $value: "1.25rem" }
  xl: { $value: "1.75rem" }
  arch: { $value: "1.875rem" }
  pill: { $value: "999px" }
size:
  $type: dimension
  target: { $value: "2.75rem" }
  target-compact: { $value: "2rem" }
  icon: { $value: "1.25rem" }
  nav: { $value: "15.5rem" }
  rail: { $value: "6rem" }
  tabbar: { $value: "4rem" }
  content: { $value: "76rem" }
  dialog: { $value: "30rem" }
breakpoint:
  $type: dimension
  md: { $value: "48rem" }
  lg: { $value: "70rem" }
shadow:
  $type: shadow
  overlay: { $value: "0 1.5rem 4rem #000000a6", $extensions: { mode.light: "0 1.5rem 4rem #1b19263d" } }
  toast: { $value: "0 0.75rem 2rem #00000080", $extensions: { mode.light: "0 0.75rem 2rem #1b192633" } }
layer:
  $type: number
  nav: { $value: 10 }
  toast: { $value: 30 }
duration:
  $type: duration
  quick: { $value: "140ms" }
  settle: { $value: "260ms" }
  fill: { $value: "620ms" }
  toast: { $value: "10000ms" }
ease:
  $type: cubicBezier
  soft: { $value: [0.22, 0.8, 0.3, 1] }
---

# Design system do planner

Este documento é o contrato visual do planner. Os valores vivem em [tokens.css](doc/design-system/tokens.css), e a [página de demonstração](doc/design-system/index.html) mostra os componentes montados com eles. Os termos do domínio seguem o [CONTEXT.md](CONTEXT.md).

Cada token do cabeçalho corresponde à variável CSS formada pelo caminho dele: `hue.indigo.fill` é `--hue-indigo-fill`. Nas cores, `$value` é o modo escuro e `mode.light` é o modo claro.

## Princípios

O planner atende uma pessoa que alterna dois papéis no mesmo dia e que abre o aplicativo no celular, muitas vezes com a secretária esperando a confirmação de um horário. Daí vêm cinco princípios.

1. **O dia aparece antes da interface.** O expediente começa à tarde e termina à noite. O cenário do Hoje acompanha a luz dessas horas, e a frase sobre ele diz o próximo compromisso.
2. **A cor preenche quando algo aconteceu.** O que está previsto fica em tom baixo. O que foi realizado fica preenchido. O estado do dia se lê de longe.
3. **Um papel por vez.** Tudo que está na tela pertence a um único módulo, e o nome dele está sempre visível.
4. **Registrar é mais rápido que consultar.** A ação de criar fica ao alcance do polegar, e o formulário chega com o máximo de respostas prontas.
5. **Calma sem apagar informação.** O movimento explica mudanças. Rótulos, situações e erros são escritos, nunca apenas sugeridos por cor ou ícone.

## Os dois módulos

Os módulos não compartilham dados, e confundi-los custa caro: um afazer criado no lugar errado não pode ser movido. A diferença precisa sobreviver a uma tela em preto e branco, por isso usa cinco sinais ao mesmo tempo.

| Sinal | Profissional | Acadêmico |
| --- | --- | --- |
| Nome escrito | "Profissional" no seletor e no título da aba | "Acadêmico" nos mesmos lugares |
| Forma | Janela em arco, no ícone e na hora de cada monitoria | Lombada de livro, no ícone, na disciplina e na sigla |
| Cenário do Hoje | Rua com sobrado | Morro com trilha e observatório |
| Telas do menu | Amanhã e Alunos só existem aqui | Disciplinas e Avaliações só existem aqui |
| Cor de ação | Âmbar, `color.professional` | Verde-água, `color.academic` |

O arco nunca aparece em componentes do Acadêmico, e a lombada nunca aparece no Profissional.

`--color-accent`, `--color-accent-on` e `--color-accent-soft` apontam para a cor do módulo ativo, definido em `data-module` na raiz. Componentes compartilhados usam esses três nomes e não conhecem os módulos.

## Cor

O fundo é quase preto com um traço de violeta, para que a luz do cenário e os preenchimentos sejam o que mais aparece. A hierarquia vem de tons de superfície, não de sombras nem de bordas fortes.

**Modos.** O aplicativo segue a preferência do aparelho. O escuro é a referência de desenho, e o claro existe para uso à luz do dia. Não há seletor de tema no produto. O cenário do Hoje é igual nos dois modos.

**Superfícies e texto**

| Papel | Token | Uso |
| --- | --- | --- |
| Fundo | `color.bg` | Página |
| Superfície | `color.surface` | Painéis, barra lateral, diálogo |
| Superfície elevada | `color.surface-raised` | Item dentro do painel, hover, aviso |
| Superfície rebaixada | `color.surface-sunken` | Campos e seletor de módulo |
| Linha | `color.line` | Divisão decorativa. Nunca é o único limite de um controle |
| Linha de controle | `color.control-line` | Borda de campo, botão secundário e horário livre |
| Texto | `color.text`, `color.text-soft` | Principal e de apoio |
| Texto desabilitado | `color.text-disabled` | Só em controle desabilitado |
| Foco | `color.focus`, `color.focus-gap` | Anel e respiro do anel |

**Situação.** `success`, `warning` e `danger` têm um tom para texto e ícone e um `-soft` para fundo. Sempre acompanham um texto. O aviso amarelo é próximo do âmbar do Profissional, então `warning` só aparece em etiqueta com ícone, nunca em botão.

**Matizes.** Seis cores dessaturadas, cada uma com três papéis: `tint` é o fundo do que está previsto, `fill` é o preenchimento do que aconteceu ou tem destaque, `ink` é o tom de texto, ícone, anel e borda sobre os outros dois.

- No Profissional, a cor indica a recorrência: `color.recurring-*` (índigo) para apoio fixo e revisão contínua, `color.oneoff-*` (barro) para reposição e reforço pontual.
- No Acadêmico, a cor indica a disciplina. O usuário escolhe entre as seis matizes, e cada disciplina tem uma sigla de três letras que acompanha a cor em todo lugar. A partir da sétima disciplina a cor se repete, e a sigla mantém a distinção.
- Sobre `fill` e `tint`, a borda de um controle usa `ink`, porque `color.control-line` não alcança 3:1 ali.

**Cenário.** Cada período tem uma imagem por módulo, uma cor de céu (`sky`) e uma cor de texto (`ink`). O `sky` repete o tom do alto da imagem: aparece enquanto ela carrega e preenche o espaço atrás da saudação.

| Período | Horas | Saudação |
| --- | --- | --- |
| `day` | 5h às 15h59 | Bom dia até 11h59, Boa tarde depois |
| `afternoon` | 16h às 17h59 | Boa tarde |
| `night` | 18h às 4h59 | Boa noite |

### Contraste medido

Razões calculadas pela fórmula da WCAG 2.2 a partir dos valores de `tokens.css`. Texto exige 4,5:1. Limite de controle e foco exigem 3:1. Quando a linha reúne vários fundos, o número é o pior caso.

| Par | Exigido | Escuro | Claro |
| --- | --- | --- | --- |
| `color.text` sobre as quatro superfícies | 4,5:1 | 13,92 | 14,23 |
| `color.text-soft` sobre as quatro superfícies | 4,5:1 | 7,73 | 6,25 |
| `color.professional` sobre as quatro superfícies | 4,5:1 | 8,99 | 5,99 |
| `color.academic` sobre as quatro superfícies | 4,5:1 | 8,91 | 5,80 |
| `color.success` sobre as quatro superfícies | 4,5:1 | 9,51 | 5,92 |
| `color.warning` sobre as quatro superfícies | 4,5:1 | 10,51 | 6,07 |
| `color.danger` sobre as quatro superfícies | 4,5:1 | 8,31 | 6,04 |
| `color.control-line` sobre as quatro superfícies | 3:1 | 3,39 | 3,45 |
| `color.focus` sobre as quatro superfícies | 3:1 | 15,46 | 14,23 |
| `color.professional-on` sobre `color.professional` | 4,5:1 | 9,86 | 7,28 |
| Textos e cor do módulo sobre `color.professional-soft` | 4,5:1 | 6,75 | 5,80 |
| `color.academic-on` sobre `color.academic` | 4,5:1 | 9,27 | 7,05 |
| Textos e cor do módulo sobre `color.academic-soft` | 4,5:1 | 6,57 | 5,49 |
| `color.success` e texto sobre `color.success-soft` | 4,5:1 | 8,50 | 5,90 |
| `color.warning` e texto sobre `color.warning-soft` | 4,5:1 | 8,99 | 6,07 |
| `color.danger` e texto sobre `color.danger-soft` | 4,5:1 | 7,90 | 5,78 |
| `hue.indigo.ink` sobre `tint` e `fill` | 4,5:1 | 5,77 | 6,10 |
| Textos sobre `hue.indigo.tint` e `fill` | 4,5:1 | 5,05 | 5,24 |
| `hue.sky.ink` sobre `tint` e `fill` | 4,5:1 | 5,64 | 5,97 |
| Textos sobre `hue.sky.tint` e `fill` | 4,5:1 | 4,59 | 5,49 |
| `hue.moss.ink` sobre `tint` e `fill` | 4,5:1 | 5,89 | 5,81 |
| Textos sobre `hue.moss.tint` e `fill` | 4,5:1 | 4,62 | 5,54 |
| `hue.rose.ink` sobre `tint` e `fill` | 4,5:1 | 5,43 | 5,76 |
| Textos sobre `hue.rose.tint` e `fill` | 4,5:1 | 4,57 | 5,30 |
| `hue.clay.ink` sobre `tint` e `fill` | 4,5:1 | 5,78 | 5,72 |
| Textos sobre `hue.clay.tint` e `fill` | 4,5:1 | 4,74 | 5,37 |
| `hue.plum.ink` sobre `tint` e `fill` | 4,5:1 | 5,41 | 6,00 |
| Textos sobre `hue.plum.tint` e `fill` | 4,5:1 | 4,71 | 5,18 |
| `hue.*.ink` sobre `color.surface` | 4,5:1 | 9,94 | 7,67 |
| Hora sobre janela acesa e apagada | 4,5:1 | 11,67 | 11,67 |
| `scene.day.ink` sobre `scene.day.sky` | 4,5:1 | 5,87 | 5,87 |
| `scene.afternoon.ink` sobre `scene.afternoon.sky` | 4,5:1 | 11,60 | 11,60 |
| `scene.night.ink` sobre `scene.night.sky` | 4,5:1 | 19,09 | 19,09 |
| Saudação sobre a imagem, dia | 4,5:1 | 5,66 | 5,66 |
| Saudação sobre a imagem, tarde | 4,5:1 | 4,96 | 4,96 |
| Saudação sobre a imagem, noite | 4,5:1 | 14,80 | 14,80 |

A saudação foi medida no pior pixel atrás do texto, nos dois módulos, a 360, 768 e 1280 px, e com texto a 200% em 360 e 1280 px.

`color.text-disabled` e `color.line` ficam fora da tabela: o primeiro só aparece em controles desabilitados, que a norma isenta, e a segunda é decorativa.

## Tipografia

Os títulos dão a voz do produto, e o restante precisa ser lido em um segundo, de pé, no celular. Por isso há duas famílias com papéis que não se misturam.

- **Noto Serif Display**, largura condensada de 75%: títulos, horas, média e contagem regressiva. O traço fino some em corpo pequeno, então nunca fica abaixo de `text.lg` nem é usada em texto corrido.
- **Hanken Grotesk**: todo o resto, inclusive nomes de alunos, botões e números em lista.

As duas têm licença SIL Open Font License 1.1, que permite uso e hospedagem próprios. O produto serve os arquivos do próprio domínio. A demonstração carrega do Google Fonts e, sem rede, usa as fontes de reserva declaradas em `font`.

| Token | Uso |
| --- | --- |
| `text.3xl` | Número da contagem regressiva |
| `text.2xl` | Título da tela, um por tela |
| `text.xl` | Título de diálogo e de destaque, número da média |
| `text.lg` | Título de painel, hora na agenda |
| `text.md` | Texto, nome do aluno, campo |
| `text.sm` | Texto de apoio, rótulo, botão |
| `text.xs` | Etiqueta, horário no celular. É o menor tamanho permitido |

- Campos usam `text.md` para o iOS não ampliar a página ao focar.
- Peso `strong` marca o que identifica o item: nome, rótulo, situação. `medium` marca o que se pode tocar.
- Caixa de frase em tudo. Sem palavras inteiras em maiúsculas, exceto a sigla da disciplina.
- Números alinhados em coluna usam `font-variant-numeric: tabular-nums`.

## Espaço, forma e elevação

O agrupamento vem do espaço e do tom. Os raios diminuem de fora para dentro, para que um item nunca pareça mais arredondado que o painel que o contém.

- `space.4` separa painéis e é a margem da página. O miolo do painel usa `space.5` no celular e `space.6` a partir de 768 px.
- `radius.xl` em painel e cenário, `radius.lg` em cartão interno, `radius.md` em item de fila e horário, `radius.sm` em campo, `radius.xs` em etiqueta, `radius.pill` só em botão e no item ativo da barra inferior, `radius.arch` só na janela da monitoria.
- A disciplina quebra a regra de propósito: `radius.xs` do lado da lombada e `radius.xl` do outro.
- `size.target` é a altura padrão de controle, 44 px. `size.target-compact`, 32 px, só em ação repetida dentro de cartão ou fila.
- Sombra só no que flutua: `shadow.overlay` no diálogo e `shadow.toast` no aviso.
- Diálogos usam a camada nativa do navegador. `layer.nav` e `layer.toast` ordenam o resto.

## Movimento

O movimento responde a uma ação ou à passagem do dia. Nada se mexe para enfeitar, e nenhum conteúdo espera uma animação para ser usado.

| Token | Uso |
| --- | --- |
| `duration.quick` | Hover e pressão |
| `duration.settle` | Diálogo e aviso entram, item de menu muda |
| `duration.fill` | Preenchimento do cartão a partir da janela, conteúdos que descem na fila |
| `duration.toast` | Permanência do aviso |

`ease.soft` vale para tudo. A troca de período não tem animação. Com a preferência por menos movimento, transições e animações terminam de imediato, e o resultado final é o mesmo.

## Layout

A mesma tela precisa servir ao registro rápido no celular e ao planejamento no computador. A página nunca rola na horizontal.

| Largura | Navegação | Conteúdo |
| --- | --- | --- |
| 360 a 767 px | Seletor de módulo no topo, barra inferior | Uma coluna |
| 768 a 1119 px | Barra lateral só com ícones, expansível | Uma coluna |
| 1120 px ou mais | Barra lateral expandida, recolhível | Duas colunas, até `size.content` |

`breakpoint.md` e `breakpoint.lg` registram os cortes. CSS não aceita variável em media query, então o valor é repetido ali. Componentes que mudam de forma respondem à largura do próprio contêiner, não à da janela.

## Navegação e troca de módulo

**Barra lateral.** De cima para baixo: recolher, seletor de módulo, ação principal, telas do módulo, Ajustes. Recolhida, mantém os nomes dos módulos sob os ícones. As telas viram ícones com dica, e o nome continua disponível para leitor de tela.

**Barra inferior.** Hoje, Semana, ação principal no centro, Alunos ou Disciplinas, Mais. As demais telas abrem em "Mais".

**Ação principal.** Nova monitoria no Profissional, nova pendência no Acadêmico.

**Troca de módulo.** Um toque, sem confirmação, sempre no Hoje do outro módulo. O item ativo tem fundo, borda e `aria-current`. Trocar substitui o menu inteiro, e nenhum item leva de um módulo ao outro. Ajustes é a única tela comum.

Uma tela que ainda não existe no produto não aparece no menu.

## Componentes

Regras comuns a todos os controles:

| Estado | Regra |
| --- | --- |
| Hover | Muda fundo ou borda. Nunca revela informação ou ação que só existe ali |
| Foco | Anel de 2 px em `color.focus`, afastado 2 px, com `color.focus-gap` no vão. Só aparece na navegação por teclado, e campos sempre o mostram |
| Ativo | Botão reduz a 97% |
| Desabilitado | `color.text-disabled` e, quando possível, o motivo por escrito ao lado |
| Carregando | O controle mantém o tamanho, mostra o verbo em andamento e fica com `aria-busy` |

### Botão

| Variante | Uso |
| --- | --- |
| Primário | A ação da tela ou do diálogo. Um por contexto |
| Secundário | Alternativas de mesmo nível |
| Discreto | Cancelar, desfazer, alterar, ações repetidas em lista |
| Perigo | Excluir. Só contorno, nunca o destaque da tela |

O rótulo diz o que acontece, e o aviso repete o verbo: "Marcar monitoria" produz "Monitoria marcada".

### Campos e escolhas

- Rótulo visível acima do campo. O texto de exemplo não substitui o rótulo.
- Até cinco opções conhecidas viram botões de escolha, não lista suspensa. Por dentro são `radio` nativos, e as setas do teclado funcionam.
- Opção indisponível aparece riscada, com borda tracejada, e não recebe foco.
- O erro surge ao enviar, sob o campo, com ícone e a correção escrita. O foco vai ao primeiro campo com erro, e a mensagem some quando o valor é preenchido.

### Etiqueta

Informa e não recebe clique. Usa cor de situação ou de matiz, sempre com texto. Prazo vencido diz "Atrasado" além da data.

### Cenário do Hoje

A ilustração é o elemento mais marcante do produto e a única com tantos detalhes. Todo o resto fica quieto ao redor dela.

É uma imagem pronta, e não desenho em código, para o componente continuar pequeno e a arte poder ser trocada sem mexer nele.

| Módulo | Cena | Arquivos em `doc/design-system/images/` |
| --- | --- | --- |
| Profissional | Rua com sobrado de janelas em arco | `street-day.webp`, `street-afternoon.webp`, `street-night.webp` |
| Acadêmico | Morro com trilha e observatório | `hill-day.webp`, `hill-afternoon.webp`, `hill-night.webp` |

- As três imagens de um módulo têm a mesma composição. Só mudam a luz e o astro.
- Formato WebP, 2400 por 1024 px, até 60 KB. Só a imagem do módulo e do período em uso é carregada.
- O lado esquerdo do céu fica liso, sem astro nem estrela brilhante, porque é onde entra o texto. O elemento principal fica à direita, que é a parte mantida no recorte.
- Banner com 32rem ou mais: a imagem ocupa o fundo inteiro, com um degradê de `sky` saindo do canto do texto.
- Banner mais estreito, como no celular: o texto fica sobre `sky`, e a imagem entra recortada na faixa de baixo, com uma máscara que dissolve a borda de cima. O arranjo segue a largura do banner em rem, por isso vale também para texto ampliado.
- A imagem é decorativa e não informa nada: janelas e postes acesos não representam horários nem dias. Fica oculta para leitor de tela, e os dados estão na frase e nos cartões.
- Imagem nova passa pela medição de contraste nos pixels atrás do texto antes de entrar.
- A frase tem até duas informações: a data e o próximo compromisso. Sem compromisso, diz isso: "Nenhuma monitoria hoje."

### Cartão de monitoria

Mostra hora na janela em arco, aluno ou alunos, conteúdo, tipo com ícone e recorrência.

| Situação | Aparência | Ações |
| --- | --- | --- |
| Prevista | `tint`, janela acesa | Realizada, Falta, Cancelada |
| Realizada | `fill`, janela acesa, ícone de confirmação | Alterar |
| Falta | `tint` com borda tracejada em `ink`, janela apagada | Alterar |
| Cancelada | Sem fundo, nome e hora riscados | Alterar |

- "Prevista" é a ausência de registro da monitoria, não uma quarta situação gravada.
- O registro vale no primeiro toque e abre um aviso com "Desfazer". "Alterar" permite corrigir depois.
- Com mais de um aluno, o nome vira "Júlia Sena e mais 1". A lista completa fica na monitoria aberta.
- Sem conteúdo definido, a linha diz "Sem conteúdo".

### Semana da janela de atendimento

Cada dia é uma linha e cada horário é uma coluna, porque a janela tem poucas horas. Assim os 20 horários cabem inteiros em 360 px e o desenho é o mesmo em qualquer largura.

| Estado | Aparência | Ao acionar |
| --- | --- | --- |
| Livre | Contorno, sinal de adição e "Livre" | Abre Nova monitoria com dia e hora prontos |
| Ocupado | Cores da recorrência, nome e ícones de tipo e situação | Abre a monitoria |
| Bloqueado | Listras de veneziana, cadeado e "Bloqueado" | Não é um controle |

- No celular aparece só o primeiro nome. O nome acessível traz dia, hora, aluno, tipo e situação completos.
- Um horário fora da janela daquele dia fica vazio.
- Com mais de quatro horários por dia, a linha quebra de quatro em quatro e a hora passa para dentro do horário.
- Com o texto muito ampliado no celular, os horários ficam um embaixo do outro, também com a hora dentro, e a barra inferior mostra só os ícones.
- O dia atual leva a etiqueta "Hoje".
- Uma monitoria cancelada devolve o horário a livre.

### Mês

Uma grade só para os dois módulos. O dia é um link para a semana dele. No Acadêmico, o "+" no canto do dia abre "Nova pendência" com a data preenchida; nada mais se edita no mês.

- Em contêiner largo, o dia lista até quatro itens e resume o resto em "Mais 2". Em contêiner estreito, mostra a quantidade.
- No Profissional, o item traz ícone do tipo, hora, primeiro nome e ícone da situação. O bloqueio usa cadeado e texto.
- No Acadêmico, o item traz sigla, cor da disciplina e nome da avaliação. A pendência em aberto acrescenta o ícone de lista, e a geral não tem sigla nem cor. Dias sem aula usam ícone e texto.
- Em contêiner estreito, avaliações e pendências têm contagens separadas, e o "+" fica na base do dia.
- O dia atual tem borda e número preenchido. Dias de outro mês ficam sem borda e em `color.text-soft`.
- O nome acessível do dia traz a data por extenso e os itens completos.
- Com o texto muito ampliado no celular, a grade vira uma lista de dias com a data escrita.

### Atividades pendentes

- Uma linha por atividade, com aluno, tipo, data, pontuação de apoio e observação. O nome leva à página do aluno.
- "Marcar como entregue" tira a linha, leva o foco ao título e oferece "Desfazer".

### Nova monitoria

Existe para cumprir a meta de 15 segundos no celular. Dia, hora, tipo e repetição chegam preenchidos, e o único campo que exige digitação é o do aluno.

- Aberta por um horário livre, usa aquele dia e hora. Aberta pela ação principal, usa o próximo horário livre.
- O foco começa em Aluno, com sugestões dos alunos cadastrados.
- Horários ocupados e bloqueados do dia escolhido ficam desabilitados.
- "Repetir" só aparece em tipo recorrente. "Não guardar no histórico do aluno" só aparece em tipo avulso.
- O conteúdo não é pedido, porque vem do plano do aluno ou é definido depois.
- No celular o diálogo sobe da borda inferior. Fecha com Esc, com o botão ou tocando fora, e devolve o foco a quem o abriu.

### Plano do aluno

A fila tem duas colunas para mostrar a regra mais difícil do produto: as datas ficam paradas à esquerda e os conteúdos descem à direita.

- "Empurrar" abre um espaço "Livre" naquela data e leva o conteúdo e os seguintes uma posição para baixo. O último pode passar a "Sem data", e continua visível.
- O aviso diz qual conteúdo foi empurrado e oferece "Desfazer". O mesmo comando fica na linha do espaço "Livre" depois que o aviso some.
- O foco acompanha o conteúdo empurrado.
- "Editar" abre o conteúdo para trocar o texto, mudar a posição ou remover.
- Conteúdo já trabalhado aparece sem ação. A lista mostra os três últimos.
- Se a mudança atingir uma monitoria com outros alunos, um diálogo de confirmação mostra a data e os nomes antes de aplicar.

### Pedido para IA

- Abre com nível e próximo conteúdo do aluno preenchidos. O texto final aparece inteiro antes de copiar.
- A confirmação da cópia fica dentro do diálogo. Se o navegador negar a cópia, o texto é selecionado e a tela diz como copiar.

### Cartão de disciplina

Lombada com a sigla, nome, professor, sala, horários, próxima avaliação, média e faltas.

- A média aparece em número, com vírgula, dentro de um anel de zero a dez. Ao lado, quantas avaliações já têm nota.
- Quando falta peso em parte das notas, o anel fica vazio e o texto pede o peso que falta.
- Sem notas, o anel fica vazio e o texto diz "Sem média ainda". Nunca mostra zero.
- Cada falta permitida é um quadrado: cortado quando usado, aberto quando resta. O número está escrito acima. Sem limite, ou com limite acima de quarenta, os quadrados não aparecem.
- Com duas faltas restantes ou menos, entra a etiqueta `warning`. Sem nenhuma restante, a etiqueta passa a `danger`.

### Próxima avaliação

O painel usa o `fill` da disciplina e é o único preenchido da tela. Traz o número de dias, avaliação, disciplina, data, hora e peso.

- A régua mostra os últimos sete dias até a data, com os blocos de estudo reservados. Só aparece quando faltam seis dias ou menos.
- Na véspera, o texto é "Amanhã". No dia, "Hoje". O número some nos dois casos.
- O dia com estudo reservado leva o ícone de livro aberto, e o nome acessível traz a quantidade de blocos.
- As avaliações seguintes ficam em lista, com sigla, data e dias restantes.
- Sem blocos de estudo cadastrados, a régua mostra só os dias e a avaliação.

### Bloco de estudo

- Aparece em Hoje e Semana na ordem do horário, como "Estudar" e a disciplina, com o fim e a avaliação embaixo.
- "Reservar estudo" abre com a próxima avaliação escolhida. Aberto pela Semana, usa o dia atual ou a segunda-feira da semana exibida.
- Na agenda, só o bloco de estudo e a pendência têm "Editar", porque aulas e avaliações se editam nas próprias telas.

### Pendência

- Aparece em Hoje e Semana na ordem do horário, com caixa de marcar, fim, disciplina e observações. A caixa a distingue do bloco de estudo.
- "Editar" e "Excluir" ficam na própria linha. Excluir oferece "Desfazer".
- Concluída fica riscada e no lugar. No Mês, só aparece a que está em aberto.
- O formulário começa em "O que fazer", com "Geral / Sem disciplina" escolhida. Aberto pela Semana ou pelo Mês, usa o dia atual ou o primeiro dia do período exibido.
- Na tela Pendências, seguem as regras de Afazeres, com a hora e a disciplina embaixo do texto.

### Lista de avaliações

Agrupada em "Falta dar baixa", "Próximas" e "Concluídas". Cada item tem sigla, caixa de marcar, nome, disciplina, data, hora e peso.

- A etiqueta mostra os dias restantes. Trabalho vencido diz "Atrasado", e prova vencida diz "Já passou", porque prova não se entrega depois.
- Com nota, a etiqueta mostra a nota. Concluída sem nota diz isso por escrito.
- Ao marcar, o item muda de grupo e o foco vai com ele.

### Afazeres

- Lista única por módulo, chamada Pendências no Acadêmico, com campo de criação sempre visível no topo.
- A linha inteira marca o afazer. Concluído fica riscado e em `color.text-soft`, e o prazo vencido perde o tom de perigo.
- O cabeçalho da tela diz a qual módulo a lista pertence.
- Prazo vencido usa tom de perigo e a palavra "Atrasado". O prazo de hoje usa tom de aviso.
- Notas livres e materiais da monitoria seguem as mesmas regras de separação, e o material usa a mesma linha marcável do afazer.

### Aviso temporário

- Um por vez. Um novo substitui o anterior.
- Fica acima da barra inferior no celular e no rodapé em telas maiores.
- Some após `duration.toast`, e a contagem para enquanto o ponteiro ou o foco estiver nele.
- É anunciado por uma região `status` e não rouba o foco.
- Dentro de um diálogo, "Desfazer" aparece no próprio diálogo, porque o aviso fica fora do alcance enquanto ele está aberto.
- Toda ação do aviso precisa existir em outro lugar da tela, exceto desfazer uma exclusão. Erros nunca aparecem só em aviso.

### Vazio, erro e carregando

| Estado | Regra |
| --- | --- |
| Vazio | Diz o que falta e oferece a ação que resolve. Usa a janela apagada no Profissional e o livro fechado no Acadêmico |
| Erro | Diz o que falhou e se algo se perdeu, com "Tentar de novo". Sem pedir desculpas e sem código técnico |
| Carregando | Blocos no formato do conteúdo e um texto `status`. Só depois de 300 ms, para não piscar em carga rápida |

## Acessibilidade

A meta é WCAG 2.2 nível AA em todos os fluxos.

- Toda ação funciona por teclado, na ordem visual, e o foco nunca fica sob a barra inferior ou o aviso.
- Ao trocar de tela, o foco vai ao título, e o título da aba diz tela e módulo.
- Situação, tipo, módulo e disciplina têm sempre texto ou ícone além da cor.
- Alvo mínimo de 32 px, e de 44 px nas ações principais.
- O texto pode crescer até 200% sem corte, por isso alturas são mínimas e medidas de texto são relativas.
- O nome acessível de um controle contém o texto visível nele.
- No modo de alto contraste do sistema, monitorias e horários ganham borda, e a opção marcada usa a cor de seleção do sistema.

## O que evitar

- Cor como único sinal de módulo, situação, tipo ou disciplina.
- Matiz de disciplina ou cor de situação em botão de ação.
- Mais de uma ilustração grande por tela, ou cenário fora do Hoje.
- Serifa em texto corrido, em nomes de alunos ou abaixo de `text.lg`.
- Sombra em painel ou cartão.
- Valor de cor, espaço ou raio escrito direto no componente.
- Animação de entrada em cada painel, e movimento que se repete sem parar fora do carregamento.
- Nome de aluno em título de aba, endereço ou aviso do navegador.
- Pontos, sequências, medalhas ou qualquer recompensa por uso.
- Telas, desenhos, nomes ou textos do material de referência visual.
