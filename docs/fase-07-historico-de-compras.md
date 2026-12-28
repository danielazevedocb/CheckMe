# Fase 7: Histórico de compras

**Status:** Concluída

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

- Cada lista gera uma única compra, garantida pelo banco. Removê-la do histórico permite finalizar a lista de novo.
- Só os itens marcados entram no histórico. Itens sem preço aparecem, mas não somam no total.
- Restaurar o mesmo backup duas vezes não duplica compras. Um backup anterior ao histórico não apaga as compras do aparelho.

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

- [x] Upgrade da v6 preserva todos os dados.
- [x] Finalizar uma compra a registra uma única vez.
- [x] Gasto mensal confere com a soma das compras.
- [x] Backup antigo continua sendo restaurado.
