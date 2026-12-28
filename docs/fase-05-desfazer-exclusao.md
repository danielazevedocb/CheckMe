# Fase 5: Desfazer exclusão

**Status:** Concluída

## Contexto

Deslizar um item o apaga na hora, sem confirmação.

## Objetivos

- Mostrar "Removido: nome do item" com a ação "Desfazer" por alguns segundos.
- Restaurar o item com todos os dados e na mesma posição.

## Decisões

- O item é apagado imediatamente e recriado ao desfazer. Assim, fechar o app não deixa exclusão pendente.
- O menu "Remover" passa a usar o mesmo fluxo e dispensa a confirmação.
- Remover a lista inteira continua pedindo confirmação.

## Execução

1. `components/ui/snackbar.tsx`, anunciado ao leitor de tela.
2. `restoreItem` em `repositories/item-repository.ts`.
3. Integrar em `app/checklist/[id].tsx`.

## Critérios de pronto

- [x] Desfazer recupera todos os campos, inclusive conclusão e posição.
- [x] Excluir dois itens seguidos permite desfazer o último.
- [x] O aviso não cobre o campo de adicionar nem é cortado com fonte grande.
