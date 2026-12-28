# Fase 6: Testes automatizados

**Status:** Concluída

## Contexto

O projeto não tem testes. As áreas de maior risco são as migrations e os repositories, onde um erro pode apagar dados.

## Objetivos

- Rodar `npm test` localmente, sem emulador.
- Cobrir migrations, repositories, backup e funções de texto e valores.

## Fora de escopo

- Testes E2E e meta de cobertura.

## Decisões

- `jest-expo`, na versão do SDK instalado.
- SQLite real em memória no Node, atrás de um adaptador com a mesma interface usada pelo app. Simular as respostas do SQL não provaria as migrations.

## Defeitos encontrados e corrigidos

- O upgrade direto da v1.x para a versão atual apagava todos os itens: a migration v5 recria `checklists` com `DROP TABLE`, o que disparava a exclusão em cascata.
- O upgrade da v1.0 não criava as colunas `color` e `position`, e as telas falhariam ao ler as listas.

Limite conhecido: a migration v5 já publicada não copia quantidade e preço dos itens da v1.x.

## Critérios de pronto

- [x] Instalação nova e upgrade desde versões antigas chegam ao mesmo schema.
- [x] O upgrade preserva listas e itens.
- [x] Exportar e restaurar um backup devolve os mesmos dados.
- [x] Uma falha durante a restauração não altera o banco.
