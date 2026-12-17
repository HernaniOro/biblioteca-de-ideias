# Biblioteca

Uma biblioteca virtual para guardar os livros que você leu e, dentro de cada um, as ideias que ele fez nascer. Funciona no celular e no computador, em português, sem instalação.

## Como usar

Abra `index.html` em qualquer navegador moderno. Não há servidor, dependências nem etapa de compilação.

- **✚ Livro** cadastra um livro: título (obrigatório), autor, data em que terminou de ler, de 0 a 5 estrelas, temas separados por vírgula e, se quiser, o endereço de uma imagem de capa.
- Toque num livro da **Estante** para abrir sua página. Lá você escreve ideias (com página ou citação opcional), edita e exclui o livro e cada ideia. Excluir sempre pede confirmação. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> guarda a ideia.
- A **busca** procura em títulos, autores, temas e no texto das ideias, sem diferença de acentos ou maiúsculas.
- **Todas as ideias** lista todas as ideias, das mais novas para as mais antigas, cada uma com o seu livro.
- No computador, a estante e o livro aparecem lado a lado; no celular, uma coisa de cada vez, com o botão **← Estante** (o botão Voltar do aparelho também funciona).

## Endereço na internet

A biblioteca está publicada em <https://hernanioro.github.io/biblioteca-de-ideias/>, pelo GitHub Pages, a partir do ramo `gh-pages` do repositório público `HernaniOro/biblioteca-de-ideias`. Abra esse endereço no celular ou no computador; pelo menu do navegador dá para adicioná-lo à tela inicial.

O repositório guarda só o código do app. Os livros e as ideias continuam apenas no navegador de cada aparelho, nunca no GitHub. O arquivo vazio `.nojekyll` faz o GitHub Pages servir os arquivos como estão, sem processá-los.

## Onde ficam os dados

Tudo fica no próprio navegador (`localStorage`), guardado a cada alteração. Cada aparelho e cada navegador tem a sua cópia.

Para levar a biblioteca de um aparelho para outro, ou guardar um backup, use o menu **Cópia**:

- **Exportar cópia de segurança** baixa um arquivo `biblioteca-AAAA-MM-DD.json`.
- **Importar cópia de segurança** junta o arquivo ao que já existe, sem perder nada: livros novos são acrescentados e, num livro que já está na estante, os dados do livro vêm do arquivo e as ideias dos dois lados se somam (a mesma ideia fica com a versão editada por último). Por isso uma ideia excluída num só aparelho volta se ainda estiver no arquivo; basta excluí-la de novo. Um arquivo que não seja uma cópia da biblioteca é recusado sem mudar nada.

Limpar os dados do navegador apaga a biblioteca daquele navegador: exporte uma cópia de vez em quando.

## Capas

Sem um endereço de capa, o app procura a capa pelo título (e autor) no [Open Library](https://openlibrary.org/). Isso envia o título e o autor ao Open Library. Quando não há capa, ou sem internet, o livro recebe um vitral feito com as cores da paleta e a inicial do título; a busca é tentada de novo quando a internet voltar.

## Aparência

A paleta vem de uma fotografia de folhas de outono e está definida uma única vez, no início de `styles.css`:

| Token | Cor | Uso |
| --- | --- | --- |
| `--folha` | `#374001` | temas |
| `--ouro` | `#E88006` | botões principais, molduras douradas |
| `--terra` | `#5A1903` | fundos das páginas e ideias |
| `--coral` | `#E86431` | citações |
| `--rubi` | `#E94130` | ações de excluir |

O estilo lembra a arte sacra cristã: letras de inscrição (Cinzel) e de manuscrito (Cormorant Garamond), capitulares iluminadas, molduras de ouro, arcos ogivais, vitrais e uma luz que desce do alto. As animações são suaves e só acontecem ao chegar a uma tela ou ao tocar em algo; com a opção do sistema "reduzir movimento", nada se move.

As fontes vêm do Google Fonts; sem internet, o navegador usa fontes serifadas parecidas.

## Arquivos

- `index.html`: a página e suas janelas.
- `styles.css`: paleta, layout e animações.
- `app.js`: dados, estante, busca, ideias, capas e cópia de segurança.
