# Publicação na Vercel e no Neon

Roteiro para colocar o planner na internet e para atualizá-lo depois. Os comandos são de PowerShell e rodam na pasta do projeto.

**Use apenas alunos fictícios** até que P-01, P-04 e RNF-07 estejam resolvidos no [documento de engenharia](engineering-document.md).

## Como as partes se ligam

| Parte | Papel |
| --- | --- |
| GitHub | Guarda o código. Cada envio para a `main` publica uma nova versão |
| Vercel | Executa o site e a API, em São Paulo |
| Neon | Guarda os dados, em São Paulo |

O Neon oferece dois endereços para o mesmo banco. Trocar um pelo outro é o erro mais fácil de cometer aqui:

| Endereço | Como reconhecer | Onde usar |
| --- | --- | --- |
| Compartilhado | Tem `-pooler` no nome | Na Vercel, porque o site abre várias conexões curtas |
| Direto | Não tem `-pooler` | No computador, para criar tabelas e contas |

Os dois endereços contêm a senha do banco. Não os envie por mensagem nem os coloque no repositório, que é público.

## Primeira publicação

### 1. Criar o banco no Neon

1. Crie a conta em [neon.com](https://neon.com), no plano gratuito.
2. Crie um projeto chamado `planner`, na região **AWS South America (São Paulo)**. A região não pode ser alterada depois.
3. Deixe desativada a opção de login do próprio Neon, se ela aparecer. O planner já tem o seu.
4. Abra **Connect** e localize os dois endereços. A opção **Connection pooling** alterna entre o compartilhado e o direto.

### 2. Criar as tabelas

Crie o arquivo que guarda o endereço **direto**. O Git o ignora.

```powershell
notepad .env.neon
```

Escreva uma única linha e salve:

```text
DATABASE_URL=endereço direto copiado do Neon
```

Crie as tabelas. O comando mostra o banco de destino e pede confirmação.

```powershell
npm run db:migrate -- --env .env.neon
```

### 3. Criar a conta de acesso

O comando pede nome, e-mail e senha. A senha não aparece na tela.

```powershell
npm run user:create -- --env .env.neon
```

### 4. Preparar a conta da Vercel

1. Crie a conta em [vercel.com](https://vercel.com), no plano Hobby, entrando com o GitHub.
2. Nas configurações da equipe, abra **Data Preferences** e desative o uso de dados para treinar IA. No Hobby, essa opção [vem ativada](https://vercel.com/changelog/updates-to-terms-of-service-march-2026). Faça isso antes de importar o projeto.

### 5. Importar o projeto

1. Em **Add New**, **Project**, importe o repositório `planner` e autorize o acesso somente a ele.
2. Escolha o nome do projeto. Ele define o endereço do site, como `https://nome-escolhido.vercel.app`.
3. Mantenha as opções de build sugeridas. A região e a versão do Node já estão definidas no repositório.
4. Cadastre as três variáveis abaixo, somente no ambiente **Production**.

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | Endereço **compartilhado** do Neon, com `-pooler` |
| `BETTER_AUTH_URL` | Endereço do site, com `https://` e sem barra no final |
| `BETTER_AUTH_SECRET` | Segredo novo, gerado pelo comando a seguir |

O comando gera o segredo e o coloca na área de transferência, sem mostrá-lo:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" | Set-Clipboard
```

5. Clique em **Deploy**.
6. Compare o endereço publicado com `BETTER_AUTH_URL`. Se forem diferentes, corrija a variável e use **Redeploy**: mudanças em variáveis só valem na publicação seguinte.

### 6. Conferir

- [ ] O site abre em `https://` e mostra a tela de login.
- [ ] Uma senha errada é recusada, e a conta criada entra.
- [ ] É possível criar um aluno fictício, marcar uma monitoria e registrá-la.
- [ ] Os dados continuam lá depois de sair e entrar de novo.
- [ ] O site funciona no celular.
- [ ] A publicação mostra a região `gru1` para as funções.
- [ ] O uso de dados para treinar IA está desativado (RNF-07).

## Publicar mudanças

Enviar para a `main` publica sozinho. Quando houver arquivo novo em `drizzle/`, atualize o banco **antes** do envio, para que o site novo não procure uma tabela que ainda não existe:

```powershell
npm run db:migrate -- --env .env.neon
```

Se uma versão sair com defeito, abra **Deployments** na Vercel, escolha a anterior e use **Instant Rollback**. Isso volta o código, mas não o banco.

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| O build falha com "Variáveis de ambiente ausentes ou inválidas" | Falta uma das três variáveis no ambiente Production |
| O build falha em uma branch que não é a `main` | Esperado: as variáveis existem somente em Production, para que versões de teste não acessem o banco |
| O login falha mesmo com a senha certa | `BETTER_AUTH_URL` diferente do endereço aberto no navegador |
| O login informa muitas tentativas | O limite é de cinco por minuto. Espere e tente de novo |
| O comando pede a conexão direta | O `.env.neon` está com o endereço que tem `-pooler` |
| "Esse banco ainda não tem as tabelas do planner" | Falta a etapa 2 |
| A primeira tela demora depois de um tempo sem uso | O Neon gratuito suspende o banco após cinco minutos parado |

## Se um segredo vazar ou um aparelho for perdido

- **Endereço do banco**: gere outra senha no Neon, atualize `DATABASE_URL` na Vercel e no `.env.neon`, e publique de novo.
- **Celular ou computador perdido**: o login dura 400 dias e se renova com o uso. Troque o `BETTER_AUTH_SECRET`, como abaixo, para desconectar todos os aparelhos.
- **`BETTER_AUTH_SECRET`**: gere outro valor, atualize na Vercel e publique de novo. Todos precisarão entrar outra vez.
