# Fase 6: Testes automatizados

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

## Critérios de pronto

- [ ] Instalação nova e upgrade desde versões antigas chegam ao mesmo schema.
- [ ] O upgrade preserva listas e itens.
- [ ] Exportar e restaurar um backup devolve os mesmos dados.
- [ ] Uma falha durante a restauração não altera o banco.
