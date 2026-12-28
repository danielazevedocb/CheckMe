# Fase 2: Usabilidade e botões

## Contexto

Os botões parecem estranhos e competem entre si. Problemas observados no app:

- "Editar" aparece duas vezes na tela da lista: no topo e no rodapé.
- "Remover" a lista é um botão vermelho grande, com o mesmo destaque da ação mais usada.
- Botões ocupam a largura inteira mesmo quando são secundários, em formato de pílula longa.
- O menu "⋮" abre uma janela branca do sistema, mesmo no tema escuro.
- Criar uma lista mostra um aviso que precisa ser fechado antes de usá-la; salvar a edição também.
- Botões, filtros e campos usam formatos diferentes sem um critério.

## Objetivos

- Uma ação principal por tela, reconhecível de imediato.
- Ações raras ou destrutivas acessíveis, sem disputar atenção.
- Menus com a aparência do app nos dois temas. Confirmações continuam na janela do sistema.

## Fora de escopo

- Trocar paleta, ícones, fonte ou navegação.
- Adotar uma biblioteca de componentes.

## Decisões

- Refinamento, não redesenho: mantém o Material 3 e os tokens atuais.
- `Button` continua com as quatro variantes. O destaque vem de escolher a variante certa e da largura.
- Na lista, editar, remover e, na fase 4, compartilhar ficam em um menu "⋮" no topo.
- Um único componente de menu inferior atende o menu da lista, o do item e a escolha do tipo de checklist.
- Depois de criar, a lista abre direto. Depois de salvar, a tela apenas volta.
- Confirmações destrutivas nomeiam o que será apagado.

## Execução

1. `components/ui/action-sheet.tsx`, com os tokens do tema.
2. Revisar `components/ui/button.tsx`: formato, estados e contraste.
3. Aplicar em `app/checklist/[id].tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/nova.tsx`, `app/checklist/edit/[id].tsx` e `app/config.tsx`.
4. Registrar a base visual existente em `DESIGN.md`.

## Critérios de pronto

- [x] Cada tela tem no máximo um botão principal.
- [x] Nenhuma ação repetida na mesma tela.
- [x] Menus corretos nos temas claro e escuro.
- [x] Alvos de toque de 48 dp e contraste mínimo de 4,5:1 nos textos dos botões.
- [ ] Nada cortado em 320 dp com fonte 2x. Conferido na lista e nos menus; falta em Configurações e Nova.
