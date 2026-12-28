# Design do CheckMe

Fonte da verdade visual do app. Descreve o que o código define hoje; em divergência, o código vale.

## Visão

Checklists locais e rápidas, usadas com uma mão e sem conexão. A interface é direta e calma: uma ação principal por tela e o resto sob demanda. Produto e público: [PRODUCT.md](PRODUCT.md).

## Base

- Material 3 adaptado, com React Native `StyleSheet`. Sem biblioteca de componentes.
- Ícones: Ionicons. Emojis só no ícone da checklist e nos cartões de tipo da tela Nova.
- Fonte do sistema.

## Tokens

Tudo em [constants/theme.ts](constants/theme.ts). Não use hex solto em estilos.

| Papel | Token | Uso |
|---|---|---|
| Ação principal | `primary` / `primaryForeground` | Um botão por tela, botão + e progresso |
| Selecionado | `primaryContainer` / `onPrimaryContainer` | Filtros, prioridade, tipo e ícone escolhidos |
| Destrutivo | `destructive` | Texto, ícone e contorno de ações que apagam |
| Concluído | `success` | Item marcado e valor comprado |
| Controle | `outline` | Contorno de campos, filtros e botões secundários |
| Separação | `border` | Contorno de cartões neutros |

- Raio (`Shapes`): 8 em campos e filtros, 12 em botões e cartões, 16 no botão +, 28 em janelas inferiores e busca.
- Larguras e margens: `Layout` e `useResponsiveLayout()`.
- Cores das checklists: [constants/checklist-colors.ts](constants/checklist-colors.ts).

## Componentes

| Componente | Quando usar |
|---|---|
| `Button` `primary` | A ação principal da tela |
| `Button` `secondary` | Alternativa à principal; contorno |
| `Button` `ghost` | Cancelar ou ação de baixa ênfase |
| `Button` `danger` | Apagar, somente quando a ação precisa ficar visível na tela |
| `ActionSheet` | Menu "⋮", escolha de tipo e de destino |
| `FilterChips` | Escolha única curta: filtros e prioridade |
| `Snackbar` | Desfazer a remoção de um item; não use para sucesso comum |
| `QuickAddBar` | Adicionar itens em sequência, fixa no rodapé da lista |
| `FloatingActionButton` | Criar checklist na tela inicial |

## Padrões

- Editar, remover e outras ações ocasionais ficam no menu "⋮", nunca repetidas na tela.
- Confirme ações destrutivas nomeando o que será apagado. Remover um item é a exceção: apaga na hora e oferece "Desfazer".
- Sucesso não interrompe: criar abre a lista e salvar volta à tela anterior.
- Telas estreitas ou com fonte ampliada (`isNarrow`) empilham os controles.

## Acessibilidade

- Alvos de toque de 48 dp e contraste WCAG AA.
- Sem cortes a partir de 320 dp, com fonte do sistema até 2x.
- Estado e prioridade não dependem só de cor.
- Movimento reduzido respeitado em animações novas.

## Tom

Português do Brasil, frases curtas, "você". Botões dizem a ação e o objeto: "Remover lista", "Fazer backup".
