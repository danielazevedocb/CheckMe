---
name: debugging
description: >-
  Investiga bugs, testes falhando e comportamento inesperado até a causa raiz
  antes de corrigir: reprodução, evidência, hipótese, correção e teste de
  regressão. Use quando o usuário relatar erro, falha, teste intermitente ou
  correção que não funcionou. Para revisar um diff, use code-review; para
  gargalo de React/Next.js, vercel-react-best-practices.
---

# Debugging

Corrija a causa, não o sintoma. Não proponha correção antes de explicar por que o erro acontece; se ainda for hipótese, diga que é.

Proporcional: em erro óbvio, como typo ou import faltando, confirme a causa, corrija e verifique, sem percorrer todas as etapas.

## 1. Investigar

1. Leia a mensagem e o stack trace completos.
2. Reproduza com passos exatos. Sem reprodução, colete mais dados em vez de adivinhar.
3. Veja o que mudou: diff, commits recentes, dependências, configuração e ambiente.
4. Siga o valor errado para trás, de quem falhou até quem o criou. A correção fica na origem.
5. Em fluxo com várias camadas (cliente, API, serviço, banco, CI), registre o que entra e sai de cada fronteira para achar onde quebra. Não registre segredo nem dado pessoal, e remova a instrumentação no fim.
6. Compare com um caso parecido que funciona no mesmo projeto e liste as diferenças.

## 2. Testar a hipótese

- Uma hipótese por vez: "a causa é X porque Y".
- Faça o menor experimento que a confirme ou derrube, mudando uma variável.
- Se falhar, desfaça o experimento antes do próximo. Não empilhe correções.

## 3. Corrigir

1. Procure os chamadores da função afetada; corrija uma vez no código compartilhado, não em cada chamador.
2. Quando houver runner, escreva um teste que falhe pelo motivo certo antes da correção. Sem runner, use uma reprodução repetível; não instale framework só para isso.
3. Aplique uma correção, sem refatoração ou melhoria junto.
4. Se dado inválido causou o erro, valide na fronteira de entrada. Adicione outra camada só quando houver outro caminho real até o mesmo ponto.

**Depois de três correções sem sucesso, pare.** Cada tentativa que revela problema em outro lugar indica falha de desenho: apresente o que foi testado e discuta a abordagem com o usuário.

## Teste intermitente

- Espere pela condição, não por tempo fixo: troque `sleep` por espera com limite e mensagem clara, usando o recurso do runner já adotado.
- Tempo fixo só quando o próprio tempo é o comportamento testado, com comentário do motivo.
- Se só falha junto com outros testes, procure estado compartilhado e rode por partes até achar quem o altera.

## 4. Verificar antes de concluir

| Afirmação | Evidência necessária |
| --- | --- |
| Bug corrigido | O cenário original, executado de novo, passa |
| Teste de regressão válido | Falha sem a correção e passa com ela |
| Testes passam | Saída da suíte nesta rodada, não de antes |
| Build funciona | Comando de build com sucesso; lint não substitui |

Rode a suíte do projeto, não só o teste novo, e relate falhas que encontrar mesmo que não as tenha causado. Sem poder executar, diga o que falta verificar em vez de "deve funcionar".

## Relato

Causa raiz com `arquivo:linha`, evidência, correção, verificação e pendências. Se a causa não foi encontrada, diga o que foi descartado e qual dado falta.

Origem: adaptada de obra/superpowers (MIT); ver [aviso de terceiros](NOTICE.md).
