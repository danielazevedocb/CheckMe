# Refinamento de interface existente

Adaptado de pbakaus/impeccable (Apache 2.0); ver [aviso de terceiros](../NOTICE.md). Use em pedidos como "deixe mais forte", "mais discreto", "simplifique", "melhore a tipografia ou a cor" e em onboarding. [Direção visual](visual-direction.md) cobre identidade nova.

## Refinar ou redesenhar

- **Refinar** preserva identidade, comportamento, textos e tudo fora do alvo.
- **Redesenhar** preserva conteúdo, função e restrições, e troca a aparência. Não fique no meio-termo de polir o visual descartado.
- Se o pedido não deixar claro, assuma refinamento e diga isso.
- Mexa só no alvo citado. Cor, fonte ou componente novo no sistema precisa de aprovação. Não altere afirmações factuais do texto sem perguntar.

## Tipo de superfície

Escolha pela tela, não pelo produto: o mesmo SaaS tem landing e painel.

| Tipo | A pessoa veio para | Prioridade |
| --- | --- | --- |
| Persuadir (landing, preços) | decidir | oferta clara e ação visível no início; pode ter visual marcante |
| Operar (painel, formulário) | concluir tarefa | navegação e controles familiares, estados claros; identidade em tipografia, cor, densidade e um detalhe próprio |
| Ler (documentação, artigo) | entender | coluna confortável, hierarquia e orientação; identidade na moldura, não atrás do texto |
| Experiência (portfólio, galeria) | ver a obra | o trabalho lidera e a interface recua |

## Mais forte

Uma seção parece fraca em geral porque não usa os recursos que as vizinhas já usam.

1. Compare com as melhores seções da mesma página: escala do título, contraste, densidade, motivo visual.
2. Amplie o que o sistema já tem, em uma única decisão clara, e acalme o entorno. Se tudo aumentar, nada se destaca.
3. Teste sem o texto: a estrutura ainda mostra o que importa?

Mais efeitos não é mais força.

## Mais discreto

1. Ache a origem do excesso: saturação, contraste, peso, movimento, quantidade ou escala.
2. Reduza nela e mantenha poucos pontos fortes. Texto cinza com cards iguais não é discreto, é genérico.
3. Preserve affordance, contraste e hierarquia.

## Simplificar

1. Defina a tarefa principal da tela e corte ou recolha o que não a ajuda.
2. Uma ação principal, opções comuns como padrão, detalhes sob demanda, menos etapas.
3. Troque contêiner por espaço e alinhamento; não aninhe cards.
4. Não esconda informação necessária para decidir nem remova função sem avisar. Liste o que saiu.

## Tipografia e cor

- Texto corrido com pelo menos 16px e 45 a 75 caracteres por linha; mais espaço acima do título do que abaixo.
- `text-wrap: balance` em títulos e `pretty` em parágrafos, como melhoria progressiva.
- Números que se comparam usam algarismos tabulares.
- Texto claro em fundo escuro costuma pedir um pouco mais de entrelinha.
- Em fundo colorido, derive o texto secundário do tom do fundo ou do texto, não de cinza genérico.
- A cor mais forte pertence a um papel definido; não gaste a cor da ação principal em decoração.
- Contraste mínimo: 4,5:1 em texto comum; 3:1 em texto grande, ícones, controles e foco. Meça nos dois temas.

## Primeiro uso e estados vazios

O objetivo do onboarding é levar ao primeiro resultado útil, não ensinar o produto inteiro.

- Peça só o necessário agora, permita pular e não bloqueie o produto.
- Ensine no momento do uso. Tour, se houver, curto, dispensável e repetível pela ajuda.
- Registre o que já foi visto por conta, não só por navegador.

| Estado vazio | Conteúdo |
| --- | --- |
| Primeiro uso | o que aparecerá aqui, por que importa e ação para começar ou modelo |
| Esvaziado pela pessoa | mensagem leve e forma de criar de novo |
| Busca sem resultado | termo buscado e como limpar ou ampliar filtros |
| Sem permissão | motivo, sem expor dado, e como pedir acesso |
| Falha | o que ocorreu e tentar de novo |

## Verificação

Compare antes e depois na mesma largura. Confirme que o resto da tela não mudou, que as ações funcionam igual e que ainda parece o mesmo produto.
