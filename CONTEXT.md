# Planner — Glossário do Domínio

_Contém apenas termos já resolvidos em entrevista, especificação ou registro explícito._

_Mantido por `/ad-domain`._

## Language

### Aluno

**Definition:** Pessoa atendida em uma monitoria, identificada por nome completo.

_Avoid_: usar "aluno" para o próprio usuário no Módulo Acadêmico; ali ele é "o usuário".

### Atividade Avaliativa

**Definition:** Prova ou atividade ligada a nota que o usuário aplica ou acompanha em uma monitoria, com situação pendente ou entregue.

_Avoid_: "avaliação", que pertence ao Módulo Acadêmico.

### Aula

**Definition:** Encontro de uma disciplina que o usuário assiste na graduação.

_Avoid_: usar "aula" para o que o usuário conduz; isso é uma monitoria.

### Avaliação

**Definition:** Prova ou trabalho de uma disciplina que o usuário faz ou entrega, com data e nota.

_Avoid_: "atividade avaliativa", que é aplicada a alunos no Módulo Profissional.

### Bloco de Estudo

**Definition:** Período reservado na semana para o usuário estudar uma disciplina.

_Avoid_: "aula" e "sessão". O primeiro é da faculdade, e o segundo lembra monitoria.

### Bloqueio

**Definition:** Dia ou horário em que não há monitoria apesar de estar dentro da janela de atendimento, por feriado ou ajuste.

_Avoid_: "dia sem aula", ambíguo entre os dois módulos.

### Dias sem Aula

**Definition:** Período do semestre em que a faculdade não tem aula, por feriado ou recesso.

_Avoid_: "bloqueio", que pertence ao Módulo Profissional.

### Disciplina

**Definition:** Componente da graduação que o usuário cursa em um semestre, com horários, avaliações, notas e faltas.

_Avoid_: "matéria", termo da demo de referência para o que o professor leciona.

### Falta

**Definition:** Ausência do usuário em uma ou mais aulas de uma disciplina no mesmo dia, contada em número de aulas.

_Avoid_: usar "falta" sem contexto para a ausência de aluno em monitoria; essa é a presença no Registro da Monitoria.

### Janela de Atendimento

**Definition:** Dias e horas em que o usuário pode receber monitorias, divididos em horários de uma hora; hoje, terça a sábado, das 16h às 20h.

_Avoid_: "horário-base", "grade". Sugerem turmas ou atividades já alocadas em cada horário.

### Módulo Acadêmico

**Definition:** Parte do planner que organiza a rotina do usuário como estudante de graduação: disciplinas que cursa, avaliações que faz e blocos de estudo.

_Avoid_: "módulo escolar", "módulo pedagógico". Ambos sugerem a rotina de quem ensina.

### Módulo Profissional

**Definition:** Parte do planner que organiza a rotina do usuário como professor de inglês: monitorias que conduz, alunos que acompanha e atividades avaliativas que aplica.

_Avoid_: "módulo de trabalho". Confunde-se com trabalho acadêmico, que pertence ao outro módulo.

### Monitoria

**Definition:** Sessão de inglês com data e hora que o usuário conduz para um ou mais alunos, recorrente (apoio fixo, revisão contínua) ou avulsa (reposição, reforço pontual).

_Avoid_: "aula", que nomeia o que o usuário assiste na graduação; "turma", porque não há grupo fixo.

### Pendência

**Definition:** Tarefa livre do usuário na graduação, com disciplina, dia, horário e observações opcionais, que fica aberta até ser concluída.

_Avoid_: "afazer", que é a tarefa do Módulo Profissional; "atividade pendente", que é de um aluno.

### Plano do Aluno

**Definition:** Sequência de conteúdos planejada para um único aluno acompanhado de forma recorrente.

_Avoid_: "plano de aula", que sugere um plano por sessão ou por turma.

### Registro da Monitoria

**Definition:** Anotação do que ocorreu em uma monitoria: conteúdo trabalhado, observações e, quando houver, atividade avaliativa e pontuação de apoio.

_Avoid_: "diário de notas", "lançamento". A nota oficial é responsabilidade da escola e fica fora do planner.

### Semestre

**Definition:** Período letivo da graduação, com primeiro e último dia, ao qual as disciplinas pertencem.

_Avoid_: "período", ambíguo com um bloqueio ou com dias sem aula.

## Relationships

- O mesmo usuário usa o **Módulo Profissional** e o **Módulo Acadêmico**, que não compartilham telas, tarefas nem notas livres.
- A secretária da escola marca, remarca e cancela cada **Monitoria**; o usuário reproduz isso no planner.
- Uma **Monitoria** ocupa um horário da **Janela de Atendimento**.
- Um **Bloqueio** impede monitorias em parte da **Janela de Atendimento**.
- Uma **Monitoria** trabalha um único conteúdo, igual para todos os participantes. Enquanto o professor não o define, ela mostra o próximo conteúdo do **Plano do Aluno** de cada um.
- Uma **Monitoria** tem no máximo um **Registro da Monitoria**.
- Uma **Monitoria** avulsa pode existir sem vínculo com o histórico de um **Aluno**.
- Um **Plano do Aluno** pertence a um único **Aluno**; empurrar seus conteúdos não altera a agenda nem o plano de outros.
- Um **Semestre** tem várias **Disciplinas** e vários períodos de **Dias sem Aula**, e não se cruza com outro.
- Uma **Disciplina** tem várias **Aulas**, **Avaliações** e **Faltas**.
- Um **Bloco de Estudo** pertence a uma **Disciplina** e pode apontar para uma **Avaliação**.
- Uma **Pendência** pode pertencer a uma **Disciplina** ou ser geral.

## Flagged ambiguities

(nenhuma)
