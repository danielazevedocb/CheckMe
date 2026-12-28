# Fase 4: Compartilhar a lista

## Objetivos

- Enviar uma lista como texto por WhatsApp, e-mail ou qualquer app do aparelho.

## Fora de escopo

- Listas colaborativas e importação do texto recebido.

## Decisões

- `Share`, do React Native, sem dependência nova.
- Pendentes primeiro, concluídos depois. No mercado, inclui quantidade, preço e total estimado.
- A lista inteira é enviada, mesmo com busca ou filtro ativo.

## Execução

1. `utils/share-checklist.ts`: monta o texto.
2. Ação "Compartilhar" em `app/checklist/[id].tsx`.

## Critérios de pronto

- [ ] Texto correto para listas de mercado e do dia a dia.
- [ ] Lista vazia não oferece a ação.
- [ ] Cancelar o envio não mostra erro.
