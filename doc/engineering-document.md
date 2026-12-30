# Documento de Engenharia: Planner

## 1. Objetivo

Construir um planner digital para um professor de inglês que dá monitorias e também cursa graduação. São dois módulos separados:

- **Profissional**: agenda de monitorias, histórico e plano de cada aluno.
- **Acadêmico**: disciplinas, avaliações, notas, faltas e estudos da graduação.

O ponto de partida foi uma [demo de planner para professores](https://www.nykbokuniewicz.com/planner-demo). Ela supõe uma professora com a mesma turma o dia todo e várias matérias. A rotina real é outra: não há turma fixa, os alunos têm níveis diferentes e a secretária da escola controla a agenda. Por isso o produto aproveita ideias da demo, mas não busca paridade com ela.

Os termos do domínio estão definidos em [CONTEXT.md](../CONTEXT.md).

### Como ler as origens

- **Decidido**: definido na entrevista de escopo.
- **Proposto**: recomendação de engenharia ainda não confirmada.

Prioridades:

- **P1**: primeira versão, com login, agenda de monitorias, alunos, registro e histórico.
- **P2**: plano do aluno, preparação, afazeres e notas livres.
- **P3**: módulo Acadêmico.
- **P4**: complementos.

## 2. O que entra e o que sai da demo

| Funcionalidade da demo | Profissional | Acadêmico | Motivo |
| --- | --- | --- | --- |
| Telas Hoje e Semana | Entra | Entra | Cada módulo tem as suas |
| Tela Amanhã | Entra | Sai | Reúne os materiais das monitorias do dia seguinte |
| Tela Mês | Entra | Entra | Proposto |
| Horário-base semanal | Adaptado | Adaptado | Vira janela de atendimento em um e grade de aulas no outro |
| Dias sem aula | Adaptado | Entra | No Profissional, vira bloqueio de dia ou horário |
| Eventos recorrentes | Adaptado | Adaptado | Só apoios fixos e aulas da graduação se repetem |
| Empurrar aulas em sequência | Adaptado | Sai | Vale só para o plano de um aluno. Na graduação, a sequência é do professor da disciplina |
| Recuperar atraso ("I'm behind") | Sai | Sai | Coberto pelo plano do aluno |
| Cópias e materiais | Entra | Sai | Por monitoria |
| Diário de avaliações | Sai | Adaptado | O professor não lança notas oficiais. Na graduação, vira provas e trabalhos |
| Contagem regressiva | Sai | Entra | Ligada à próxima avaliação |
| Afazeres e notas livres | Entra | Entra | Uma lista por módulo |
| Reuniões e itens de ação | Sai | Sai | Não selecionado |
| Impressão | Sai | Sai | Não selecionado |
| Plano para substituto | Sai | Sai | Não se aplica a monitorias |
| Mapa curricular por mês | Sai | Sai | Não há currículo fixo |
| Pedido para IA | Entra | Sai | Texto copiável, sem IA integrada |
| Tela do ano, objetivos em tela cheia, páginas próprias, ajuda, quatro estilos visuais | Sai | Sai | Proposto: não sustentam a rotina descrita |

**Entram sem existir na demo:** login, cadastro e histórico de alunos, registro da monitoria, notas e faltas da graduação e blocos de estudo.

**Fora do escopo:** lançamento de notas oficiais, acesso da secretária ou de alunos, integração com sistemas da escola, cobrança e qualquer cópia de código, marca, textos ou visual da demo.

## 3. Requisitos funcionais

### 3.1 Comuns

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| COM-01 | Entrar e sair com login e senha, permanecendo conectado até sair: o login dura 400 dias, o máximo aceito pelos navegadores, e o prazo recomeça com o uso | P1 | Decidido |
| COM-02 | Não oferecer cadastro público; a conta é criada pelo administrador, com `npm run user:create` no terminal | P1 | Proposto |
| COM-03 | Alternar entre os módulos Profissional e Acadêmico, que não misturam dados nas telas | P1 | Decidido |
| COM-04 | Manter afazeres com texto, prazo e situação, em uma lista por módulo; no Acadêmico, a lista se chama Pendências (ACA-10) | P2 | Decidido |
| COM-05 | Manter notas livres com título e texto, separadas por módulo | P2 | Decidido |
| COM-06 | Desfazer a exclusão logo após excluir | P4 | Proposto |

### 3.2 Módulo Profissional

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| PRO-01 | Configurar a janela de atendimento por dia da semana, dividida em horários de uma hora. Valor inicial: terça a sábado, das 16h às 20h | P1 | Decidido |
| PRO-02 | Criar monitoria em um horário livre com aluno ou alunos, tipo (apoio fixo, revisão contínua, reposição, reforço pontual) e conteúdo | P1 | Decidido |
| PRO-03 | Criar monitoria a partir do horário vazio da semana informando só aluno e tipo | P1 | Proposto: o professor digita o que a secretária avisa, então o registro precisa ser rápido |
| PRO-04 | Repetir monitoria a cada semana ou a cada duas semanas | P1 | Decidido |
| PRO-05 | Remarcar ou cancelar uma ocorrência sem alterar as demais, ou encerrar a recorrência a partir de uma data | P1 | Decidido; encerramento proposto |
| PRO-06 | Bloquear dia ou horário por feriado ou ajuste | P1 | Decidido |
| PRO-07 | Exibir Hoje com as monitorias do dia, alunos, conteúdo e materiais | P1 | Decidido |
| PRO-08 | Exibir a Semana conforme a janela de atendimento, com horários livres, ocupados e bloqueados | P1 | Decidido |
| PRO-09 | Exibir Amanhã com os materiais a preparar | P2 | Decidido |
| PRO-10 | Exibir o Mês com as monitorias e os bloqueios | P4 | Proposto |
| PRO-11 | Cadastrar aluno com nome completo, nível de inglês e turma de origem opcional | P1 | Nome decidido; demais campos propostos |
| PRO-12 | Registrar a monitoria: situação (realizada, falta ou cancelada), conteúdo trabalhado e observações. Sem registro, ela aparece como prevista | P1 | Decidido; situações propostas |
| PRO-13 | Registrar atividade avaliativa na monitoria: tipo (prova, reposição, recuperação ou atividade), situação (pendente ou entregue) e pontuação de apoio opcional | P1 | Decidido |
| PRO-14 | Listar as atividades avaliativas pendentes | P4 | Proposto |
| PRO-15 | Consultar o histórico do aluno, formado pelos registros das monitorias | P1 | Decidido |
| PRO-16 | Registrar monitoria avulsa sem vincular ao histórico de um aluno | P1 | Decidido |
| PRO-17 | Montar o plano do aluno como sequência ordenada de conteúdos | P2 | Decidido |
| PRO-18 | Empurrar um conteúdo e os seguintes no plano de um aluno, com opção de desfazer | P2 | Decidido; desfazer proposto |
| PRO-19 | Anexar à monitoria links e uma lista do que imprimir ou separar, com marcação de pronto | P2 | Decidido |
| PRO-20 | Montar um texto copiável para pedir exercícios a uma IA, com nível, conteúdo e dificuldades, sem o nome do aluno | P4 | Decidido |

### 3.3 Módulo Acadêmico

| ID | Requisito | Prioridade | Origem |
| --- | --- | --- | --- |
| ACA-01 | Cadastrar semestre com início, fim e dias sem aula | P3 | Decidido |
| ACA-02 | Cadastrar disciplina com professor, sala, cor e horários semanais | P3 | Decidido; cor proposta |
| ACA-03 | Exibir Hoje e Semana com aulas, avaliações, blocos de estudo e pendências | P3 | Decidido |
| ACA-04 | Exibir o Mês com as avaliações e as pendências em aberto | P4 | Proposto |
| ACA-05 | Cadastrar avaliação (prova ou trabalho) com disciplina, data, peso e situação | P3 | Decidido; peso proposto |
| ACA-06 | Listar as próximas avaliações com contagem regressiva | P3 | Decidido |
| ACA-07 | Registrar a nota de cada avaliação e calcular a média da disciplina | P3 | Decidido |
| ACA-08 | Registrar faltas e mostrar quantas ainda são permitidas | P3 | Decidido |
| ACA-09 | Reservar blocos de estudo na semana, ligados a uma disciplina e, se houver, a uma avaliação | P4 | Decidido; prioridade proposta |
| ACA-10 | Manter pendências com texto, disciplina, dia, horário e observações, criadas pela Semana, pelo Mês, por um dia do mês ou pela própria lista | P4 | Decidido |

## 4. Regras de negócio

**RN-01. Um horário, uma monitoria.** Um horário da janela recebe no máximo uma monitoria, com um ou mais alunos. Um único conteúdo vale para todos os presentes.

**RN-02. A secretária decide a agenda.** O planner não sugere nem escolhe horário de reposição. Ele registra o que já foi combinado.

**RN-03. Bloqueio.** Não se cria monitoria em horário bloqueado, e as recorrências pulam o bloqueio. Se já houver monitoria no período, o sistema mostra quais são e pede confirmação antes de cancelá-las. Remover o bloqueio não traz de volta o que foi cancelado.

**RN-04. Recorrência quinzenal.** Um bloqueio não muda a alternância das semanas. Exemplo: apoio nos dias 3, 17 e 31; com o dia 17 bloqueado, o próximo continua sendo o dia 31.

**RN-05. O conteúdo segue a sequência, não a data.** O plano do aluno é uma fila ordenada. Cada monitoria futura do aluno recebe o próximo conteúdo pendente. Se uma monitoria é cancelada ou o aluno falta, o conteúdo passa para a próxima.

**RN-06. Empurrar.** Afeta apenas o plano de um aluno e nunca muda data ou hora de monitoria.

| Monitoria da Ana | Antes | Depois de empurrar B |
| --- | --- | --- |
| Dia 7 | A | A |
| Dia 14 | B | (livre) |
| Dia 21 | C | B |
| Sem data marcada | (nenhum) | C |

**RN-07. Nada se perde.** Conteúdo sem monitoria futura permanece visível no plano como "sem data". Na demo, a última aula empurrada desaparece das telas.

**RN-08. Monitoria compartilhada.** Se empurrar o plano de um aluno mudar o conteúdo de uma monitoria com outros participantes, o sistema avisa e pede confirmação. O plano dos outros não muda.

**RN-09. Pontuação de apoio.** É anotação livre do professor. Não gera média nem equivale à nota oficial.

**RN-10. Média da disciplina.** É a média ponderada das avaliações com nota. Avaliação sem nota não conta como zero. Se nenhuma avaliação com nota tem peso, a média é simples. Se só parte delas tem peso, o sistema pede os que faltam e não mostra média. A fórmula precisa ser conferida com a faculdade.

**RN-11. Limite de faltas.** É definido em cada disciplina, em número de aulas. O sistema avisa quando restarem duas faltas ou menos. O limite é opcional; sem ele, aparece só o total de faltas.

**RN-12. Módulos separados.** O sistema não avisa sobre choque entre uma monitoria e um compromisso da graduação. É consequência da separação decidida.

**RN-13. Links.** Só `http` e `https` são aceitos.

**RN-14. Módulos não se referenciam.** Um dado do Profissional nunca aponta para um dado do Acadêmico, nem o contrário. Os dois apontam apenas para o usuário. Afazeres e notas livres existem separadamente em cada módulo e não são movidos de um para o outro.

**RN-15. Monitoria avulsa sem aluno.** Guarda uma descrição no lugar do aluno. A tela orienta a não escrever nomes ali, porque excluir um aluno não alcança texto livre.

**RN-16. Mudança da janela.** Alterar a janela de atendimento não cancela nem esconde monitorias já marcadas fora dela.

**RN-17. Encerrar recorrência.** A partir da data escolhida, as ocorrências deixam de existir. As que já tinham sido editadas aparecem como canceladas, com o conteúdo preservado. As já registradas continuam como estão.

**RN-18. Excluir aluno.** Monitorias e recorrências só dele são apagadas. Nas compartilhadas, sai apenas o aluno.

**RN-19. Quando registrar.** Só se registra monitoria de hoje ou do passado, e não cancelada. Sem conteúdo informado, o registro aproveita o conteúdo previsto.

**RN-20. Presença.** Na monitoria compartilhada, cada aluno pode estar presente ou ausente. Falta significa que ninguém compareceu e não tem conteúdo trabalhado.

**RN-21. Monitoria registrada.** Não pode ser remarcada, alterada, cancelada nem bloqueada. Para isso, é preciso remover o registro antes.

**RN-22. Atividade avaliativa.** Pertence a um aluno que participa da monitoria. A monitoria avulsa sem aluno não tem atividade avaliativa.

**RN-23. Histórico do aluno.** Mostra só as monitorias registradas, com a presença e as atividades daquele aluno. As observações da monitoria compartilhada aparecem no histórico de todos os participantes.

**RN-24. Desfazer cancelamento.** Uma monitoria cancelada volta a prevista com o mesmo conteúdo, desde que o horário continue livre e sem bloqueio.

**RN-25. Baixa no plano.** Registrar a monitoria como realizada conclui o conteúdo do plano de cada aluno presente, salvo se o professor desmarcar a opção no registro. Falta não conclui nada. Remover o registro devolve o conteúdo ao começo da fila.

**RN-26. Conteúdo próprio da monitoria.** Um conteúdo escrito na monitoria vale só naquela data e substitui o plano. O conteúdo do plano passa para a monitoria seguinte.

**RN-27. Conteúdo previsto da monitoria compartilhada.** Sem conteúdo próprio, a monitoria mostra o próximo conteúdo do plano de cada participante. Para trabalhar um só com todos, o professor escreve o conteúdo da monitoria.

**RN-28. Espaço livre.** O espaço aberto ao empurrar pertence à monitoria, acompanha uma remarcação e pode ser desfeito enquanto ela não for registrada.

**RN-29. Texto livre no Profissional.** Afazeres e notas livres não têm ligação com aluno. A tela orienta a não escrever nomes ali, pelo mesmo motivo da RN-15.

**RN-30. Semestres.** Dois semestres não se cruzam. A tela abre no semestre de hoje; entre semestres, no próximo; sem próximo, no último.

**RN-31. Aulas.** Repetem toda semana nos horários da disciplina, do primeiro ao último dia do semestre. Dias sem aula escondem as aulas e mantêm as avaliações.

**RN-32. Sigla.** Tem três letras ou números e não se repete no mesmo semestre. O sistema sugere sigla e cor, e o usuário pode trocar.

**RN-33. Choque de horário na graduação.** Dois horários da mesma disciplina não se cruzam. Disciplinas diferentes podem se cruzar, porque a grade é da faculdade.

**RN-34. Situação da avaliação.** É pendente ou concluída, e só o usuário muda. A pendente com data passada continua na lista, em "Falta dar baixa". A contagem regressiva considera só as pendentes de hoje em diante.

**RN-35. Peso.** É opcional e vai de 1% a 100%. O sistema não exige que os pesos da disciplina somem 100%.

**RN-36. Excluir na graduação.** Excluir a disciplina apaga horários, avaliações, notas, faltas, blocos de estudo e as pendências ligadas a ela. Excluir o semestre apaga também as disciplinas e os dias sem aula. As duas exclusões pedem confirmação.

**RN-37. Nota.** Vai de 0 a 10, com até duas casas decimais. Dar nota conclui a avaliação. Para reabrir uma avaliação com nota, é preciso apagar a nota antes.

**RN-38. Registro de falta.** Cada disciplina tem um registro de falta por dia, com a quantidade de aulas perdidas, de 1 a 10. A data fica dentro do semestre e não pode ser futura. Registrar além do limite é permitido, e o sistema mostra o excesso.

**RN-39. Bloco de estudo.** Vale para um dia, com início e fim, e não se repete. Pertence a uma disciplina e pode apontar para uma avaliação dela. Dois blocos não se cruzam. Um bloco pode coincidir com aula, e o sistema não impede.

**RN-40. Excluir avaliação com estudo reservado.** Os blocos continuam na agenda, sem a avaliação. Desfazer a exclusão religa os blocos.

**RN-41. Mês.** Mostra as semanas inteiras que tocam o mês. As contagens do cabeçalho consideram só os dias do mês. Cada dia abre a semana correspondente.

**RN-42. Atividades pendentes.** A lista reúne todos os alunos, da atividade mais antiga para a mais nova. Marcar como entregue tira a atividade da lista e a mantém no histórico.

**RN-43. Desfazer exclusão.** Vale para itens isolados: bloqueio, conteúdo do plano, material, avaliação, falta, dias sem aula, bloco de estudo, afazer, pendência e nota livre. Aluno, disciplina e semestre pedem confirmação antes e não podem ser desfeitos, porque apagam outros dados junto. Um bloqueio só volta se nenhuma monitoria tiver sido marcada no período.

**RN-44. Pedido para IA.** O texto é montado no navegador e copiado pelo usuário; o sistema não o guarda nem o envia. O nome e os sobrenomes do aluno são trocados por "o aluno", com ou sem acento. Nomes de outras pessoas não são reconhecidos, e a tela orienta a não escrevê-los.

**RN-45. Pendência.** Só o texto é obrigatório. A disciplina é opcional, e sem ela a pendência é geral. O horário exige o dia, e o fim exige o início. Várias pendências podem ficar no mesmo dia e no mesmo horário, e nenhuma bloqueia aula, avaliação ou bloco de estudo.

**RN-46. Pendência sem dia.** Fica só na tela Pendências. O formulário aberto pela agenda ou pela ação principal pede o dia; a tela Pendências, não.

**RN-47. Pendência concluída.** Continua riscada em Hoje, na Semana e na lista, e sai do Mês. As contagens da Semana e do Mês consideram só as pendências em aberto.

As regras RN-03 a RN-05, RN-08, RN-10, RN-11, RN-15 a RN-44, RN-46 e RN-47 são propostas.

## 5. Requisitos não funcionais

As metas numéricas são propostas.

| ID | Categoria | Requisito | Como verificar |
| --- | --- | --- | --- |
| RNF-01 | Segurança | Toda rota de dados exige sessão válida e só acessa dados da própria conta | Teste de autorização em todas as rotas |
| RNF-02 | Segurança | Toda tabela dos módulos tem `user_id` obrigatório, e toda consulta filtra pelo usuário da sessão, nunca por um valor enviado pelo navegador | Verificação do esquema do banco e teste com duas contas |
| RNF-03 | Segurança | HTTPS, senha com hash próprio para senhas, limite de tentativas de login e segredos fora do repositório, que é público | Revisão, testes e varredura de segredos |
| RNF-04 | Privacidade | Guardar do aluno somente nome completo, nível, turma de origem e registros. Sem matrícula, nascimento, documento ou contato | Revisão do modelo de dados |
| RNF-05 | Privacidade | Excluir um aluno remove nome, plano e registros. Os dados da conta podem ser exportados | Teste de ponta a ponta |
| RNF-06 | Privacidade | Nome de aluno não aparece em log, URL, texto para IA, dado de teste nem no repositório | Teste automatizado e revisão |
| RNF-07 | Privacidade | O uso de conteúdo para treinar IA fica desativado na conta da Vercel antes do primeiro dado real | Conferência manual registrada na publicação |
| RNF-08 | Durabilidade | Backup diário cifrado, em local privado, com restauração testada. As cópias ficam por 30 dias | Restauração em banco separado, conforme o [roteiro](deployment.md#cópia-de-segurança) |
| RNF-09 | Integridade | Empurrar, remarcar e cancelar nunca perdem nem duplicam conteúdo ou registro | Teste baseado em propriedades |
| RNF-10 | Integridade | Cada uma dessas operações é atômica | Falha injetada no meio da operação |
| RNF-11 | Usabilidade | Registrar no celular uma monitoria avisada pela secretária em até 15 segundos | Teste com o usuário |
| RNF-12 | Desempenho | Troca de tela em até 500 ms no percentil 95, e primeiro acesso após inatividade em até 3 s | Medição no ambiente publicado |
| RNF-13 | Responsividade | Funcionar a partir de 360 px sem rolagem horizontal da página | Teste em 360, 768 e 1280 px |
| RNF-14 | Acessibilidade | WCAG 2.2 nível AA nos fluxos P1, com uso completo por teclado | axe sem violações graves e roteiro manual |
| RNF-15 | Tempo | Horários seguem o fuso de São Paulo, e "hoje" muda à meia-noite local, com o servidor em outro fuso | Teste na virada do dia |
| RNF-16 | Custo | Operar dentro dos planos gratuitos, sem cartão cadastrado | Conferência mensal do consumo |
| RNF-17 | Manutenibilidade | Regras de recorrência e de plano do aluno isoladas de interface e banco, com cobertura mínima de 90% | Relatório de cobertura |
| RNF-18 | Manutenibilidade | O código de um módulo não importa código nem consulta tabelas do outro | Teste de arquitetura na integração contínua |
| RNF-19 | Idioma | Interface em português do Brasil | Revisão |

## 6. Arquitetura e infraestrutura

Um único projeto em TypeScript, com interface e API publicadas juntas na Vercel, e banco Postgres no Neon.

| Opção avaliada | Resultado | Motivo |
| --- | --- | --- |
| Vercel + Neon | Escolhida | Um deploy, sem custo e sem hibernação longa |
| Vercel + Render + Neon | Descartada | O serviço gratuito [dorme após 15 minutos e leva cerca de um minuto para voltar](https://render.com/docs/free) |
| Vercel + Fly.io + Neon | Descartada | O [crédito mensal de US$ 5 exige cartão, e ultrapassá-lo cobra o mês inteiro](https://docs.fly.io/about/free-trial) |
| Postgres no Supabase | Descartada | O plano gratuito [pausa após uma semana sem uso e não inclui backup](https://supabase.com/pricing) |
| Postgres no Render | Descartada | O banco gratuito [expira em 30 dias](https://render.com/docs/free) |

Tecnologias escolhidas:

| Parte | Escolha | Motivo |
| --- | --- | --- |
| Interface e API | Next.js com Tailwind | Um projeto só, com publicação direta na Vercel |
| Conexão com o Neon | Compartilhada no site e direta nas migrações, sempre com verificação completa do certificado | O site abre muitas conexões curtas, e as migrações [exigem a conexão direta](https://neon.com/docs/connect/connection-pooling) |
| Banco | Drizzle | Suporta os três schemas e as chaves compostas, com migrações em SQL que podem ser revisadas |
| Login | Better Auth, com e-mail e senha | Mantém contas e sessões no próprio banco, sem serviço externo |
| Testes | Vitest, com um Postgres temporário | Verifica as regras no banco real |
| Banco de desenvolvimento | Postgres embutido, iniciado com o projeto | Dispensa instalar Postgres ou Docker |

Limites que afetam o projeto:

- **Neon gratuito**: [1 GB por projeto, 100 horas de computação por mês, suspensão após 5 minutos sem uso e histórico de restauração de 6 horas](https://neon.com/pricing). As 6 horas não substituem backup, o que motiva o RNF-08.
- **Região**: a Vercel usa Washington por padrão e o plano Hobby permite [uma região](https://vercel.com/docs/functions/configuring-functions/region). Usar São Paulo nos dois serviços, confirmando na publicação que o Hobby aceita essa região.
- **Uso permitido**: o Hobby é restrito a [uso pessoal ou não comercial](https://vercel.com/legal/terms). Uma agenda individual e gratuita parece caber, mas os termos não tratam de uso ligado ao trabalho. Se a escola ou outros professores passarem a usar, será preciso outro plano ou provedor.
- **Treinamento de IA**: no Hobby, os mesmos termos permitem usar o conteúdo enviado para treinar modelos e compartilhá-lo com terceiros, com opção de desativar na conta. Não ficou claro se dados que passam pela aplicação estão incluídos, o que motiva o RNF-07.

## 7. Modelo de dados

### 7.1 Separação entre os módulos

Um único banco Postgres, dividido em três schemas:

| Schema | Conteúdo |
| --- | --- |
| `identity` | Usuário, credenciais e sessões de login |
| `professional` | Janela de atendimento, bloqueios, monitorias, alunos, planos, registros, materiais, afazeres e notas livres |
| `academic` | Semestres, disciplinas, aulas, avaliações, faltas, blocos de estudo, pendências e notas livres |

- Chaves estrangeiras são permitidas dentro do mesmo schema e para `identity`. Entre `professional` e `academic`, são proibidas (RN-14).
- O schema organiza e impede a mistura de assuntos. Quem protege os dados de outra conta é o `user_id` (RNF-02).
- Uma tabela filha tem o mesmo `user_id` da tabela mãe, garantido por chave estrangeira composta.
- Nomes de alunos existem somente em `professional`, o que facilita excluir, exportar e restringir o acesso a eles.

| Alternativa | Motivo da rejeição |
| --- | --- |
| Tabelas únicas de afazeres e notas, com um campo de módulo | Uma consulta sem o filtro mistura os módulos. O custo aceito é manter tabelas parecidas em dois schemas |
| Um banco por módulo | Duas conexões, dois backups e duas rotinas de atualização, sem chave estrangeira para o usuário |
| Um schema só | A separação dependeria apenas da disciplina no código |

### 7.2 Entidades

O diagrama omite o `user_id` das tabelas filhas.

```mermaid
erDiagram
    USER ||--o{ AVAILABILITY_WINDOW : defines
    USER ||--o{ BLOCKED_PERIOD : defines
    USER ||--o{ STUDENT : supports
    USER ||--o{ TUTORING_SERIES : schedules
    USER ||--o{ TUTORING_SESSION : conducts
    TUTORING_SERIES |o--o{ TUTORING_SESSION : generates
    TUTORING_SERIES ||--|{ SERIES_PARTICIPANT : includes
    STUDENT ||--o{ SERIES_PARTICIPANT : attends
    TUTORING_SESSION ||--o{ SESSION_PARTICIPANT : includes
    STUDENT ||--o{ SESSION_PARTICIPANT : attends
    TUTORING_SESSION ||--o| SESSION_RECORD : documents
    SESSION_RECORD ||--o{ GRADED_ACTIVITY : contains
    SESSION_PARTICIPANT ||--o{ GRADED_ACTIVITY : performs
    TUTORING_SESSION ||--o{ SESSION_MATERIAL : needs
    STUDENT ||--o| STUDENT_PLAN : follows
    STUDENT_PLAN ||--o{ PLAN_TOPIC : orders
    USER ||--o{ SEMESTER : attends
    SEMESTER ||--o{ NO_CLASS_PERIOD : excludes
    SEMESTER ||--o{ COURSE : contains
    COURSE ||--o{ CLASS_SCHEDULE : repeats
    COURSE ||--o{ ASSESSMENT : grades
    COURSE ||--o{ ABSENCE : counts
    COURSE ||--o{ STUDY_BLOCK : reserves
    ASSESSMENT |o--o{ STUDY_BLOCK : prepares
    USER ||--o{ PROFESSIONAL_TODO : tracks
    USER ||--o{ PROFESSIONAL_NOTE : writes
    USER ||--o{ ACADEMIC_TODO : tracks
    COURSE |o--o{ ACADEMIC_TODO : groups
    USER ||--o{ ACADEMIC_NOTE : writes
```

| Termo do glossário | Identificador | Schema |
| --- | --- | --- |
| Monitoria | `TutoringSession` | `professional` |
| Recorrência de apoio fixo | `TutoringSeries` | `professional` |
| Janela de Atendimento | `AvailabilityWindow` | `professional` |
| Bloqueio | `BlockedPeriod` | `professional` |
| Aluno | `Student` | `professional` |
| Plano do Aluno | `StudentPlan` | `professional` |
| Registro da Monitoria | `SessionRecord` | `professional` |
| Atividade Avaliativa | `GradedActivity` | `professional` |
| Semestre | `Semester` | `academic` |
| Dias sem Aula | `NoClassPeriod` | `academic` |
| Disciplina | `Course` | `academic` |
| Aula | `ClassMeeting` | `academic` |
| Falta | `Absence` | `academic` |
| Avaliação | `Assessment` | `academic` |
| Bloco de Estudo | `StudyBlock` | `academic` |
| Pendência | `AcademicTodo` | `academic` |

- A monitoria avulsa sem histórico não tem `SessionParticipant`; ela usa a descrição (RN-15).
- As ocorrências de uma `TutoringSeries` são calculadas na leitura. Só vira linha em `TutoringSession` a ocorrência alterada ou cancelada, com a data original guardada para não se repetir.
- Toda gravação que muda a agenda trava o usuário durante a transação, o que impede duas monitorias no mesmo horário.
- `PlanTopic` guarda posição, não data (RN-05). A data é calculada na leitura, sobre as monitorias previstas dos próximos 365 dias.
- O espaço livre da RN-28 fica em `SessionParticipant`, porque vale para um aluno em uma monitoria.
- Um conteúdo concluído aponta para o `SessionRecord` que deu a baixa (RN-25).
- `SessionMaterial` pertence à monitoria. Anotar material em uma ocorrência da recorrência grava essa ocorrência.
- `ClassMeeting` não é tabela: as aulas são calculadas na leitura, a partir de `ClassSchedule`, do semestre e dos dias sem aula (RN-31).
- A média e as faltas restantes não são guardadas. São calculadas na leitura, em `src/modules/academic/grades.ts` e `presentation.ts`.
- `StudyBlock` guarda a disciplina e a avaliação. O banco garante que a avaliação é da mesma disciplina e do mesmo usuário.
- Os horários da graduação são guardados em minutos do dia, porque as aulas podem não começar em hora cheia.
- Notas livres são a tabela `notes` de cada schema. O código é um só, em `src/modules/notebook`, e recebe a tabela do módulo.
- Afazeres e pendências são a tabela `todos` de cada schema. Só a do Acadêmico guarda disciplina, horário e observações; o código dela fica em `src/modules/academic/todos.ts`.

## 8. Pendências

| ID | Pendência | Quem resolve | Bloqueia |
| --- | --- | --- | --- |
| P-01 | A escola permite que o professor guarde nome completo e desempenho de alunos em sistema próprio? | Professor, com a escola | Uso com dados reais |
| P-02 | Confirmar com o professor as regras propostas da seção 4 e os itens propostos da seção 2 | Professor | Etapas 2 e 3 |
| P-03 | Conferir com a faculdade a fórmula da média (RN-10) e a contagem de faltas (RN-11 e RN-38) | Professor | Confiar na média e no limite mostrados |
| P-04 | Preparar o backup cifrado do banco publicado, agendar e conferir uma restauração | Desenvolvimento | Uso com dados reais |

## 9. Ordem de construção

Cada etapa entrega algo utilizável. A publicação na Vercel e no Neon é feita à parte, antes do primeiro uso pelo professor, conforme o [roteiro de publicação](deployment.md).

1. **Fundação**: login, troca de módulo e banco com os três schemas. COM-01 a COM-03.
2. **Agenda de monitorias**: cadastro de aluno, janela, monitorias, bloqueios, Hoje e Semana. PRO-01 a PRO-08, PRO-11 e PRO-16.
3. **Registro e histórico**: PRO-12, PRO-13 e PRO-15.
4. **Plano e preparação**: PRO-09, PRO-17 a PRO-19, COM-04 e COM-05.
5. **Graduação, agenda e prazos**: ACA-01 a ACA-03, ACA-05 e ACA-06.
6. **Graduação, notas e faltas**: ACA-07 e ACA-08.
7. **Complementos**: requisitos P4.

As etapas 1 a 3 formam a primeira versão. Até que P-01, P-04 e RNF-07 estejam resolvidos, o sistema usa apenas alunos fictícios.
