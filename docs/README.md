# Fases de desenvolvimento

Melhorias planejadas para o CheckMe, na ordem de execução. Cada fase é entregue e verificada antes da próxima.

| Fase | Melhoria | Status |
|---|---|---|
| 1 | [Backup e restauração](fase-01-backup-e-restauracao.md) | Concluída |
| 2 | [Usabilidade e botões](fase-02-usabilidade-e-botoes.md) | Concluída, com uma conferência pendente |
| 3 | [Adicionar itens em sequência](fase-03-adicionar-em-sequencia.md) | Pendente |
| 4 | [Compartilhar a lista](fase-04-compartilhar-lista.md) | Pendente |
| 5 | [Desfazer exclusão](fase-05-desfazer-exclusao.md) | Pendente |
| 6 | [Testes automatizados](fase-06-testes-automatizados.md) | Pendente |
| 7 | [Histórico de compras](fase-07-historico-de-compras.md) | Pendente |

Os testes vêm antes do histórico porque ele altera o banco, e um erro de migration pode apagar dados do usuário.

## Regras para todas as fases

- O app continua offline, sem conta e sem servidor.
- SQL somente em `repositories/`; migrations somente em `lib/database.ts`.
- Nada pode ficar cortado a partir de 320 dp de largura, com fonte do sistema até 2x.
- Verificação mínima: `npx tsc --noEmit`, `npm run lint` e teste do fluxo no emulador Android.
