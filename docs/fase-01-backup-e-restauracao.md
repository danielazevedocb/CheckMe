# Fase 1: Backup e restauração

**Status:** Concluída

## Contexto

Todas as listas ficam apenas no SQLite do aparelho. Quem troca, perde ou formata o celular pode perder tudo.

## Objetivos

- Exportar todas as listas e itens para um arquivo JSON, salvo ou enviado pelo menu de compartilhamento do sistema.
- Restaurar esse arquivo no mesmo aparelho ou em outro.
- Nunca deixar o banco pela metade: a restauração acontece inteira ou não acontece.

## Fora de escopo

- Backup automático ou agendado, sincronização e nuvem própria.
- Criptografia do arquivo. A tela avisa que o conteúdo é legível por quem tiver o arquivo.
- Preferência de tema.

## Decisões

- Formato JSON com identificação do app e número de versão, para recusar arquivos estranhos ou de versões futuras.
- IDs do banco não são exportados; a restauração gera novos.
- Ao restaurar, a pessoa escolhe entre **adicionar** às listas atuais e **substituir tudo**. Substituir pede uma segunda confirmação.
- Adicionar não procura duplicatas: restaurar duas vezes repete as listas.

## Execução

1. Instalar `expo-file-system` (já presente via Expo) e `expo-sharing` como dependências diretas.
2. `utils/backup.ts`: tipos, criação e validação do arquivo, sem acesso a banco ou aparelho.
3. `repositories/backup-repository.ts`: leitura completa e restauração em uma transação.
4. `lib/backup-file.ts`: salvar em uma pasta (Android), compartilhar, escolher e ler o arquivo.
5. `components/settings/backup-section.tsx`, usado em `app/config.tsx`.

## Riscos

| Risco | Mitigação |
|---|---|
| Arquivo inválido ou alterado | Validar tudo antes de tocar no banco |
| Falha no meio da restauração | Transação única, com reversão |
| Substituir por engano | Resumo do arquivo e segunda confirmação |
| Módulo nativo novo | Exige novo build; não chega só por atualização OTA |

## Critérios de pronto

- [x] Exportar abre o compartilhamento com o arquivo.
- [x] Restaurar em "adicionar" mantém as listas atuais.
- [x] Restaurar em "substituir" deixa somente o conteúdo do arquivo.
- [x] Título, cor, ícone, tipo, prioridade, quantidade, preço, conclusão, ordem e datas são preservados.
- [x] Arquivo inválido mostra mensagem clara e não altera nada.
