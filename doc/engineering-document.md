# Documento de Engenharia: Planner para Professores

## 1. Objetivo

Construir um planner digital para professores, com o mesmo conjunto de funcionalidades da [demo de referência](https://www.nykbokuniewicz.com/planner-demo). O professor planeja aulas por matéria e por dia, e o sistema deriva desse plano a agenda, a lista de cópias, as avaliações a lançar e o progresso do ano letivo.

O problema que o produto resolve é a replanejabilidade: quando uma aula atrasa, tudo o que vem depois precisa se mover, e refazer isso à mão em papel ou planilha é caro.

### Como ler este documento

Cada requisito tem uma origem:

- **Observado**: comportamento testado na demo.
- **Visto na tela**: a opção ou o texto existe na interface, mas o resultado não foi testado.
- **Proposto**: não vem da referência; é recomendação para o nosso produto.

E uma prioridade, que também é proposta:

- **P1**: primeira versão utilizável.
- **P2**: completa a paridade com a referência.
- **P3**: depende de decisão de produto ou de integração externa.

## 2. Diagnóstico da referência

### É um CRUD?

Em parte. Afazeres, notas, reuniões, eventos e datas importantes são CRUD direto. Três áreas têm regra de negócio e concentram o risco do projeto:

1. **Remanejamento de aulas**: empurrar, trocar e recuperar atraso respeitando dias sem aula.
2. **Recorrência**: eventos que se repetem e pulam dias sem aula, e blocos de horário que valem para um dia ou para todo dia da semana correspondente.
3. **Dados derivados**: cópias, diário de avaliações, contagem regressiva e progresso do ano são calculados a partir do plano, não cadastrados.

### Como ela funciona por dentro

| Aspecto | O que foi observado |
| --- | --- |
| Arquitetura | Página única, com HTML, CSS, JavaScript e dados iniciais embutidos. Nenhuma chamada de API do planner foi registrada |
| Persistência | `localStorage` do navegador. A demo descarta o estado a cada recarga |
| Autenticação | Não existe |
| Edições | Gravadas separadas do plano original. Os movimentos ficam em um log de operações por matéria |
| Inteligência artificial | O planner não chama um modelo. Ele monta um texto de pedido para o usuário levar ao Claude. As respostas da demo são simulações |
| Impressão | O botão não gera PDF. Ele monta um pedido com os dados da página em JSON, para o Claude gerar o arquivo |

As duas últimas linhas importam para o escopo: "gerar slides", "plano para substituto" e "imprimir" não têm implementação para clonar. Cada uma precisa ser projetada.

## 3. Escopo

**Dentro do escopo:** planejamento de aulas, agenda do dia, da semana, do mês e do ano, afazeres, notas, reuniões, cópias e materiais, controle de lançamento de avaliações, personalização visual e impressão.

**Fora do escopo:**

- Cálculo de notas ou médias. O "Gradebook" da referência só controla se a avaliação já foi lançada em outro sistema.
- Cadastro de alunos.
- Venda, cobrança e página de marketing.
- Cópia de código, marca, textos, citações e identidade visual da referência. Ela é um produto pago: replicamos funcionalidades, com código, textos e design próprios.

## 4. Vocabulário do domínio

| Termo | Identificador | Definição |
| --- | --- | --- |
| Ano letivo | `SchoolYear` | Período com início, fim e dias sem aula |
| Dia letivo | `schoolDay` | Dia de segunda a sexta que não está marcado como sem aula |
| Matéria | `Subject` | Disciplina lecionada, com cor própria |
| Aula | `Lesson` | Plano de uma matéria em um dia: título, objetivo, passos, cópias, materiais, links e tipo de avaliação |
| Bloco | `ScheduleBlock` | Faixa do horário diário. Contém uma matéria ou uma atividade fixa, como almoço |
| Unidade | `CurriculumUnit` | Tema de uma matéria em um mês do ano |
| Evento | `CalendarEvent` | Compromisso no calendário, com recorrência opcional |
| Data importante | `KeyDate` | Marco do ano, exibido na visão anual e no mês |
| Afazer | `Todo` | Tarefa com prazo, categoria e contexto (escola ou pessoal) |
| Item de preparo | `PrepItem` | Cópia a fazer ou material a separar, derivado de uma aula |
| Avaliação | `Assessment` | Prova, teste, atividade ou projeto cujo lançamento é acompanhado |

## 5. Requisitos funcionais

### 5.1 Visões de planejamento

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-01 | Exibir a tela Hoje com horário do dia, eventos, afazeres do dia, nota rápida e contagem regressiva | P1 | Observado |
| RF-02 | Destacar o bloco em andamento conforme o relógio do usuário | P2 | Observado |
| RF-03 | Exibir a tela Amanhã com o mesmo conteúdo, mais a lista do que copiar e separar | P1 | Observado |
| RF-04 | Exibir a semana em grade, de segunda a sexta, com eventos, afazeres, notas do dia, blocos e aulas | P1 | Observado |
| RF-05 | Navegar entre semanas e voltar à semana atual | P1 | Observado |
| RF-06 | Exibir o mês em calendário ou agenda, filtrando por eventos, aulas ou ambos | P1 | Observado |
| RF-07 | Exibir o ano inteiro com dias sem aula, datas importantes, dias letivos cumpridos e restantes e percentual concluído | P2 | Observado |
| RF-08 | Exibir as aulas da semana de uma matéria lado a lado: objetivo, título, passos, cópias e materiais | P2 | Observado |
| RF-09 | Exibir a página da matéria com a unidade atual, as aulas da semana e o detalhe da aula selecionada | P1 | Observado |
| RF-10 | Exibir o mapa curricular: unidade de cada matéria por mês, com a atual e a próxima | P2 | Observado |

### 5.2 Aulas e horário

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-11 | Criar, editar e excluir aula com título, objetivo, passos, cópias, materiais, tipo de avaliação e links nomeados | P1 | Edição observada; criação manual e exclusão propostas |
| RF-12 | Trocar a aula de lugar com outra da mesma matéria na mesma semana | P1 | Observado |
| RF-13 | Mover uma aula para hoje | P1 | Visto na tela |
| RF-14 | Empurrar uma aula e as seguintes da matéria em um dia letivo | P1 | Observado |
| RF-15 | Recuperar atraso: o professor indica em qual aula está hoje, e o sistema move essa aula e as seguintes | P1 | Observado |
| RF-16 | Desfazer os movimentos de uma matéria | P1 | Observado |
| RF-17 | Editar horário, nome e detalhe de um bloco, só naquele dia ou em todos os dias da semana correspondentes | P1 | Recorrência observada; dia único visto na tela |
| RF-18 | Aplicar horário especial a uma data | P2 | Presente nos dados; edição proposta |
| RF-19 | Reunir os objetivos do dia para copiar ou projetar em tela cheia | P2 | Visto na tela |
| RF-20 | Cadastrar ano letivo, dias sem aula, matérias, horário-base e mapa curricular | P1 | Proposto: na demo esses dados já vêm preenchidos |

### 5.3 Calendário

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-21 | Criar, editar e excluir evento com data, hora opcional e descrição | P1 | Criação observada; edição e exclusão vistas na tela |
| RF-22 | Repetir evento a cada semana, a cada duas semanas, todo dia letivo ou todo mês, com data-limite opcional | P1 | Repetição semanal observada; demais opções vistas na tela |
| RF-23 | Adicionar e excluir datas importantes, que também aparecem no mês | P2 | Adição e exibição observadas; exclusão vista na tela |
| RF-24 | Editar nome e data da contagem regressiva, exibida em dias corridos e em dias letivos | P2 | Visto na tela |

### 5.4 Afazeres, notas e reuniões

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-25 | Criar, concluir e excluir afazer com texto, prazo, categoria (cópias, correção, pessoal, outros) e contexto | P1 | Observado |
| RF-26 | Agrupar afazeres em hoje, esta semana e mais tarde, filtrar por categoria e contexto e mostrar o progresso | P1 | Agrupamento e progresso observados; filtros vistos na tela |
| RF-27 | Criar, editar e excluir notas com título e texto | P1 | Criação observada; edição e exclusão vistas na tela |
| RF-28 | Manter uma nota por dia, compartilhada entre as telas Hoje e Semana | P1 | Observado |
| RF-29 | Criar, editar e excluir reuniões com título, data, texto e itens de ação | P2 | Visto na tela |
| RF-30 | Transformar item de ação em afazer e indicar que já foi enviado | P2 | Observado |
| RF-31 | Extrair notas e itens de ação da imagem de uma reunião | P3 | Visto na tela |

### 5.5 Preparo e avaliações

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-32 | Derivar das aulas a lista semanal de cópias e materiais, agrupada por dia ou por matéria, com progresso | P1 | Observado |
| RF-33 | Marcar item de preparo como pronto | P1 | Observado |
| RF-34 | Listar automaticamente toda aula marcada como prova, teste, atividade ou projeto | P1 | Observado |
| RF-35 | Registrar a situação da avaliação: não lançada, faltam alguns, lançada ou não avaliada | P1 | "Lançada" observada; demais vistas na tela |
| RF-36 | Separar as avaliações futuras e contar as pendentes | P1 | Observado |
| RF-37 | Adicionar avaliação que não vem de uma aula | P2 | Visto na tela |

### 5.6 Geração, impressão e personalização

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| RF-38 | Imprimir dia, semana, mês ou plano de aulas em uma página, com o estilo escolhido | P2 | Seleção observada; geração do arquivo proposta |
| RF-39 | Montar plano para substituto: por matéria, escolher entre dar a aula planejada ou entregar um pacote de atividades, com observações | P2 | Montagem do pedido observada |
| RF-40 | Gerar slides, revisão, folha de exercícios ou atividade de saída a partir de uma aula | P3 | Montagem do pedido observada; geração simulada |
| RF-41 | Gerar rascunho de uma aula ou dos dias vazios da semana, identificado como gerado por IA até a revisão | P3 | Formulários vistos na tela; resultado simulado |
| RF-42 | Escolher entre quatro estilos visuais | P2 | Troca observada |
| RF-43 | Definir as cores de cada matéria, do fundo, da página e do menu, e restaurar o padrão | P2 | Visto na tela |
| RF-44 | Criar páginas próprias com tabela, lista de verificação e notas | P3 | Resultado simulado observado |
| RF-45 | Oferecer página de ajuda com busca e temas | P3 | Visto na tela |
| RF-46 | Criar conta, entrar e sair | P1 | Proposto; depende da decisão D-01 |

## 6. Regras de negócio

**RN-01. Dia letivo.** Sábados, domingos e dias marcados como sem aula não recebem aulas nem ocorrências de eventos recorrentes.

**RN-02. Empurrar.** A aula escolhida e as seguintes da mesma matéria avançam N dias letivos. O dia de origem fica vazio. As aulas anteriores e as outras matérias não mudam.

| Dia | Antes | Depois de empurrar a aula de quarta |
| --- | --- | --- |
| Segunda | A | A |
| Terça | B | B |
| Quarta | C | (vazio) |
| Quinta | D | C |
| Sexta | E | D |
| Próxima segunda | (vazio) | E |

A última linha é o comportamento exigido, não o da referência (seção 9).

**RN-03. Dias vazios são preservados.** Um dia vazio no meio da sequência também avança; ele não absorve o deslocamento.

**RN-04. Recuperar atraso.** O deslocamento é o número de dias letivos entre a data da aula escolhida e hoje. Exemplo observado: hoje é terça e o professor escolhe a aula da sexta anterior; ela e as seguintes avançam dois dias letivos.

**RN-05. Trocar.** As duas aulas trocam de data. Nenhuma outra se move.

**RN-06. Desfazer.** Na referência, desfazer remove todos os movimentos da matéria de uma vez. Proposta: desfazer um movimento por vez, do mais recente para o mais antigo.

**RN-07. Recorrência.** Uma ocorrência que cai em dia sem aula é omitida, não transferida. Exemplo observado: evento semanal às quintas, de 10 de dezembro a 31 de janeiro, não aparece nas duas quintas do recesso.

**RN-08. Dados derivados acompanham a aula.** Mover ou editar uma aula atualiza semana, mês, preparo e avaliações. A situação já registrada (cópia pronta, avaliação lançada) deve seguir a aula. Proposto: a referência identifica cópias por data, matéria e texto, o que não garante isso.

**RN-09. Progresso do ano.** O percentual é a razão entre dias letivos cumpridos e o total de dias letivos. Exemplo observado: 76 de 178 resulta em 43%.

**RN-10. Afazer.** Texto vazio é rejeitado. Sem prazo informado, assume a data de hoje.

**RN-11. Avaliação futura.** Só pode ser lançada a partir da data em que é aplicada.

**RN-12. Links.** Só `http` e `https` são aceitos. Os demais esquemas são rejeitados com mensagem. A referência não executa `javascript:`, mas o transforma em um link quebrado.

## 7. Requisitos não funcionais

As metas numéricas são propostas; a referência não publica nenhuma.

| ID | Categoria | Requisito | Como verificar |
| --- | --- | --- | --- |
| RNF-01 | Desempenho | Trocar de tela em até 200 ms no percentil 95, com um ano letivo completo carregado | Teste automatizado com 4 matérias e 180 dias letivos |
| RNF-02 | Desempenho | Conteúdo principal visível em até 2,5 s em rede 4G simulada | Lighthouse, métrica LCP |
| RNF-03 | Desempenho | Resposta da API em até 300 ms no percentil 95 | Teste de carga com 50 usuários simultâneos |
| RNF-04 | Integridade | Nenhuma operação de remanejamento perde ou duplica aula | Teste baseado em propriedades: o conjunto de aulas é igual antes e depois |
| RNF-05 | Integridade | Cada remanejamento é atômico | Falha injetada no meio da operação mantém o estado anterior |
| RNF-06 | Durabilidade | Edições são salvas sem botão geral de salvar, e a falha ao salvar fica visível | Teste com a rede interrompida |
| RNF-07 | Durabilidade | Backup diário, com restauração testada | Restauração em ambiente separado |
| RNF-08 | Segurança | Cada usuário acessa somente os próprios dados | Teste de autorização em todos os endpoints |
| RNF-09 | Segurança | Tráfego em HTTPS, senha com hash adequado e texto do usuário escapado na exibição | Revisão e testes de injeção de script |
| RNF-10 | Privacidade | Orientar o uso de iniciais e não ter campo para nome completo, matrícula ou nascimento de aluno. A orientação existe na referência | Revisão do modelo e das telas |
| RNF-11 | Privacidade | Permitir exportar e excluir todos os dados da conta, em linha com a LGPD | Teste de ponta a ponta |
| RNF-12 | Acessibilidade | Atender WCAG 2.2 nível AA nos fluxos P1, incluindo uso completo por teclado | axe sem violações graves e roteiro manual por teclado |
| RNF-13 | Responsividade | Funcionar a partir de 360 px sem rolagem horizontal da página. A referência se adapta a 390 px | Teste visual em 360, 768 e 1280 px |
| RNF-14 | Aparência | Respeitar tema escuro e preferência por menos movimento, como a referência | Emulação no navegador |
| RNF-15 | Compatibilidade | Duas versões mais recentes de Chrome, Edge, Firefox e Safari | Testes de ponta a ponta nos motores correspondentes |
| RNF-16 | Internacionalização | Textos fora do código, em português na primeira versão, com datas no formato local | Análise estática e revisão |
| RNF-17 | Tempo | Datas de aula são datas de calendário, sem hora nem fuso. "Hoje" segue o fuso do usuário | Testes na virada do dia e em fusos diferentes |
| RNF-18 | Manutenibilidade | Regras de remanejamento e recorrência isoladas de interface e banco, com cobertura mínima de 90% | Relatório de cobertura na integração contínua |
| RNF-19 | Observabilidade | Log estruturado de erros e de remanejamentos, sem conteúdo de notas | Revisão dos logs |

## 8. Modelo de dados proposto

```mermaid
erDiagram
    USER ||--o{ SCHOOL_YEAR : owns
    SCHOOL_YEAR ||--o{ NO_SCHOOL_DAY : excludes
    SCHOOL_YEAR ||--o{ SUBJECT : has
    SCHOOL_YEAR ||--o{ SCHEDULE_BLOCK : defines
    SCHOOL_YEAR ||--o{ CALENDAR_EVENT : contains
    SCHOOL_YEAR ||--o{ KEY_DATE : marks
    SUBJECT ||--o{ LESSON : plans
    SUBJECT ||--o{ CURRICULUM_UNIT : covers
    SUBJECT ||--o{ LESSON_MOVE : records
    SUBJECT |o--o{ SCHEDULE_BLOCK : fills
    LESSON ||--o{ PREP_ITEM : requires
    LESSON ||--o{ LESSON_LINK : references
    LESSON |o--o| ASSESSMENT : generates
    SUBJECT ||--o{ ASSESSMENT : groups
    USER ||--o{ TODO : tracks
    USER ||--o{ NOTE : writes
    USER ||--o{ DAY_NOTE : writes
    USER ||--o{ MEETING : records
    MEETING ||--o{ ACTION_ITEM : produces
    ACTION_ITEM |o--o| TODO : becomes
```

Decisões embutidas no modelo:

- `Lesson` tem identificador próprio, e a data é um atributo. Por isso cópias e avaliações seguem a aula quando ela muda de dia (RN-08).
- `Lesson` é única por matéria e data. Remanejamentos são aplicados em uma transação (RNF-05).
- `LessonMove` guarda o histórico necessário para desfazer (RN-06).
- `ScheduleBlock` vale para um dia da semana ou para uma data específica; a data específica prevalece.
- `CalendarEvent` guarda a regra de repetição. As ocorrências são calculadas, não gravadas.
- Contagem regressiva e progresso do ano são calculados na leitura.

## 9. Defeitos da referência que não devem ser replicados

| Defeito observado | Consequência | Tratamento |
| --- | --- | --- |
| Ao empurrar aulas para além da última semana carregada, a última deixa de aparecer em semana, mês e diário de avaliações | Uma prova pode sumir do planejamento sem aviso | RN-02 e RNF-04 |
| Dados só no navegador | Limpar o navegador apaga o planner, e não há uso em dois dispositivos | Decisão D-01 |
| Excluir afazer não pede confirmação nem oferece desfazer | Perda por clique acidental | Oferecer desfazer após excluir |
| A janela de objetivos não recebe o foco ao abrir, e as de cores, impressão e objetivos são anunciadas como "Sub plans" | Uso prejudicado com teclado e leitor de tela | RNF-12 |
| Idioma do documento não declarado | Leitor de tela pode usar a pronúncia errada | RNF-12 |

## 10. Decisões em aberto

| ID | Decisão | Recomendação | O que muda |
| --- | --- | --- | --- |
| D-01 | Dados no navegador ou em servidor com login | Servidor com banco relacional: evita a perda de dados da referência e permite vários dispositivos | Se for só navegador, saem RF-46, RNF-03, RNF-07 e RNF-08 |
| D-02 | IA integrada, pedido copiável ou nenhuma | Começar sem IA. O valor central está no remanejamento e não depende dela | Afeta RF-31, RF-40 e RF-41, além de custo por uso e privacidade |
| D-03 | Tecnologias de front-end e back-end | Decidir depois de D-01 e registrar em ADR | Estrutura do repositório e esteira de integração |
| D-04 | Público brasileiro ou internacional | Português e calendário letivo brasileiro. O ano da referência vai de agosto a junho | Ano letivo, feriados e textos |

## 11. Ordem de construção

Cada etapa entrega algo utilizável de ponta a ponta.

1. **Base do ano letivo**: cadastro de ano, dias sem aula, matérias e horário, com a tela Hoje. Cobre RF-01, RF-17, RF-20 e, se D-01 confirmar servidor, RF-46.
2. **Aulas e remanejamento**: edição de aula, semana, página da matéria, empurrar, trocar, recuperar atraso e desfazer. Cobre RF-04, RF-05, RF-09 e RF-11 a RF-16. É a etapa de maior risco e deve começar pelos testes da seção 6.
3. **Derivados do plano**: Amanhã, cópias e avaliações. Cobre RF-03 e RF-32 a RF-36.
4. **Calendário e registros**: mês, eventos recorrentes, afazeres e notas. Cobre RF-06, RF-21, RF-22 e RF-25 a RF-28.
5. **Paridade**: requisitos P2.
6. **Extensões**: requisitos P3, conforme D-02.

A primeira versão está pronta quando todos os requisitos P1 passam em teste de ponta a ponta e RNF-04, RNF-05, RNF-08 e RNF-12 estão verificados.
