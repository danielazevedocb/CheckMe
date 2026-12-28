# Interface com templates no servidor

Use quando o HTML vier de Django templates, Jinja, `html/template`, templ ou equivalente, sem React. Direção visual, estados, acessibilidade e refinamento valem igual; mudam a base de componentes e a interação.

## Base visual

- Preserve o que o projeto usa: CSS próprio, Bootstrap, Tailwind, biblioteca de componentes.
- Projeto novo sem design system: HTML semântico com tokens em variáveis CSS, e Tailwind se o usuário aceitar a etapa de build. Biblioteca de componentes só em CSS é opcional; proponha, não instale por conta própria.
- shadcn/ui e Magic UI são React: não os adicione nem migre o frontend para usá-los. Se a tela exigir muita interação no cliente, apresente a troca por frontend separado como decisão do usuário.
- Painel feito em ferramenta Python (Streamlit, Dash, NiceGUI): use tema, layout e componentes dela antes de CSS que dependa da estrutura interna.

## Componentes

- Um layout base com blocos e parciais para o que se repete (botão, campo com erro, tabela vazia), no mecanismo do próprio template.
- Parcial recebe dados prontos; consulta e regra de negócio ficam fora do template.
- Mantenha o escape automático. Não marque conteúdo de usuário como seguro para resolver formatação.
- Tailwind lê os arquivos como texto: escreva classes completas. `text-{{ cor }}-600` não é gerada; mapeie o estado para a classe inteira. Confira se os templates estão no caminho analisado.

## Interação

- Comece com link e formulário que funcionam sem JavaScript; acrescente interação por cima.
- Use elementos nativos (`dialog`, `details`, `button`) antes de recriar comportamento.
- Em erro de validação, devolva o formulário preenchido, com a mensagem junto do campo (`aria-describedby`, `aria-invalid`), sem repetir senha.
- Após envio com sucesso, redirecione para evitar reenvio ao recarregar.

Com HTMX, quando já adotado ou escolhido:

- Respostas 4xx e 5xx não substituem conteúdo por padrão. Se o servidor devolve 422 com o formulário, configure `responseHandling`; trate falha de rede e 5xx com aviso visível.
- O foco só é restaurado em elemento com `id` estável. Defina para onde ele vai quando o elemento some.
- Mostre envio em andamento, evite envio duplo e anuncie mudança relevante com região `aria-live` já presente na página.
- Fragmento e página completa passam pela mesma autorização; formulário mantém a proteção CSRF do framework.

Confira opções e versão no Context7 antes de configurar.
