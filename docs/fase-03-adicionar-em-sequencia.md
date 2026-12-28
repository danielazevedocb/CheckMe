# Fase 3: Adicionar itens em sequência

## Contexto

O formulário fecha a cada item salvo. Montar uma compra de 20 itens exige abri-lo 20 vezes.

## Objetivos

- Digitar um item, tocar em Enter e seguir para o próximo sem fechar o teclado.
- Manter o formulário completo para quem quer informar preço, quantidade, descrição ou prioridade.

## Decisões

- Um campo rápido fixo na parte de baixo da lista, com o botão de adicionar ao lado.
- O item entra com prioridade média, quantidade 1 e sem preço. Detalhes são ajustados pelo menu do item.
- O campo só é limpo depois que o item foi salvo; em caso de erro, o texto permanece.
- Uma busca ativa é limpa ao adicionar, para o item novo aparecer.

## Execução

1. `components/checklist/quick-add-bar.tsx`.
2. Integrar em `app/checklist/[id].tsx` e rever o rodapé da lista.
3. Ajustar teclado e área segura.

## Critérios de pronto

- [ ] Cinco itens seguidos sem fechar o teclado.
- [ ] Texto vazio não cria item, e toques repetidos não duplicam.
- [ ] O campo fica visível com o teclado aberto em tela pequena e com fonte grande.
