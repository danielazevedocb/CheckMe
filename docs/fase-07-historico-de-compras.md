# Fase 7: Histórico de compras

## Contexto

O app não registra quando uma compra foi feita. "Repetir última compra" usa a data de criação da lista.

## Objetivos

- Registrar data, itens, quantidades e preços ao finalizar uma compra.
- Mostrar compras anteriores e o gasto por mês.
- Sugerir itens pela frequência de compra.

## Decisões

- Ação explícita "Finalizar compra". Marcar o último item não finaliza sozinho.
- O histórico guarda uma cópia dos itens: editar ou apagar a lista não muda compras passadas.
- Sugestões só aparecem com pelo menos três compras do mesmo item.
- "Repetir última compra" passa a usar o histórico e mantém a regra atual para quem ainda não tem histórico.

## Execução

1. Schema v7: tabelas `purchases` e `purchase_items`, sem alterar as existentes.
2. Testes da migration, com a base da fase 6.
3. Repository, telas de histórico e sugestões.
4. Incluir o histórico no backup, com nova versão do formato e leitura da anterior.

## Riscos

| Risco | Mitigação |
|---|---|
| Migration com perda de dados | Somente criar tabelas; testar o upgrade |
| Itens com nomes diferentes ("Leite" e "leite") | Comparar pelo nome normalizado |

## Critérios de pronto

- [ ] Upgrade da v6 preserva todos os dados.
- [ ] Finalizar uma compra a registra uma única vez.
- [ ] Gasto mensal confere com a soma das compras.
- [ ] Backup antigo continua sendo restaurado.
