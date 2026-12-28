# Prisma 8

Use quando o projeto estiver na major 8 ou o usuário pedir migração para ela. Em dez/2026 a 8 é *release candidate*, sem garantia de compatibilidade entre candidatas; confirme o estado em [release status](https://www.prisma.io/docs/orm/release-status) antes de recomendar para produção.

A 8 não é a 7 com ajustes: mudam arquivo de schema, comandos, client e API de consulta. As demais referências desta skill descrevem a 7 e anteriores; os princípios de segurança, transação curta, migração revisada e autorização continuam valendo.

## Armadilha de versão

- `npm install prisma` e `npx prisma` sem versão instalam a CLI 8, que não lê `schema.prisma`. `@prisma/client` continua na 7.
- Em projeto 7, fixe `prisma` e `@prisma/client` em `^7` e use `npx prisma@7` onde a versão não estiver travada (CI, comando avulso).
- Erro `CLI.V7_COMMAND` indica comando da 7 na CLI 8. Verifique `npm ls prisma @prisma/client` antes de mudar código.
- Requisitos da 8: Node 22.18+, 24.11+ ou 26+; TypeScript 5.9+.

## Equivalências

| Prisma 7 | Prisma 8 |
| --- | --- |
| `schema.prisma` | `src/prisma/contract.prisma`, com `// use prisma-8` na primeira linha |
| `generator` e `datasource` | seção `orm` de `prisma.config.ts` |
| `prisma generate` | `prisma contract emit` (commite `contract.json` e `contract.d.ts`) |
| `migrate dev` | `db update` em desenvolvimento; `migration plan` para criar o arquivo a commitar |
| `migrate deploy` | `db migrate` |
| `migrate status` | `migration status` |
| `db push` | `db init` em banco vazio; `db update` depois |
| `db pull` | `contract infer` |
| `validate` | sem equivalente; `contract emit` valida e `db verify` compara com o banco |
| `db seed` | sem equivalente; script próprio |
| `new PrismaClient()` | `db` exportado de `src/prisma/db.ts` |
| `prisma.user.findMany({ where })` | `db.orm.public.User.where(...).all()` |
| `findUnique` | `.whereUnique(...).first()` |
| `update` / `delete` | `.where(...).updateFirst(...)` / `.where(...).deleteFirst()` |
| `take` / `skip` | `.limit(n)` / `.offset(n)` |
| `cursor` com `skip: 1` | `.cursor(...)` sem `skip`: a linha do cursor já fica de fora |
| `$transaction(async (tx) => ...)` | `db.transaction(async (tx) => ...)`, consultando por `tx.orm` |
| `$queryRaw` / `$executeRaw` | `db.raw.sql` com `.returnsRow(...)` ou `.affectedCount()`, depois `.build()`; execute com `db.query` ou `db.execute` |
| `$extends` | não existe; middleware ou coleções próprias |

`DateTime` sem argumento passa a ser `timestamptz(3)`; para manter a coluna da 7 use `DateTime(storage: timestamp)`. `Json` da 7 equivale a `Jsonb`.

Ainda indisponíveis na candidata consultada: filtro dentro de coluna JSON, `upsert` aninhado, `set` de lista de relação e códigos de erro no estilo `P2002`. Confira a [lista atual](https://www.prisma.io/docs/orm/coming-from-prisma-orm-7#not-available-yet).

## Cuidados

- `db update` pode alterar e remover dados. Confirme o banco apontado por `DATABASE_URL`, rode `--dry-run` antes e peça autorização para perda de dados. Produção usa `db migrate`.
- Em banco criado pela 7, não rode `db init` nem `db update`; siga a transferência de migrations do guia oficial.

## Migrar da 7

Só a pedido, como tarefa própria. Informe que é candidata e o que falta. O [guia incremental](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental) mantém as duas versões lado a lado no PostgreSQL e move uma rota por vez. Outros bancos têm suporte diferente: confirme em [supported databases](https://www.prisma.io/docs/orm/supported-databases).
