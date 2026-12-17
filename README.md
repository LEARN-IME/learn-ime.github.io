# Site do LEARN

Site da Liga de Estudos de Aprendizado de Máquina e Redes Neurais (IME-USP), publicado no GitHub Pages.
Feito com [Astro](https://astro.build): todo o conteúdo fica em arquivos de texto dentro de `src/content/`,
e o site é gerado e publicado sozinho a cada mudança.

## Como editar o site

Há três jeitos, do mais fácil ao mais técnico.

### 1. Pelo painel (diretoria)

1. Entre em **https://app.pagescms.org** com sua conta do GitHub.
2. Abra este repositório. Aparece um menu com Eventos, Encontros, Hall da Fama, Projetos, Pesquisa, Gradiente, Diretoria, História e Configurações.
3. Edite ou crie o que precisar e clique em **Salvar**.
4. Em cerca de um minuto o site está atualizado (acompanhe na aba **Actions** do repositório).

Fotos e imagens são enviadas pelo próprio painel e ficam em `public/uploads/`. PDFs da Gradiente ficam em `public/gradiente/`.

### 2. Por issue (qualquer membro)

Quem não tem acesso ao repositório pode sugerir conteúdo em **Issues → New issue**, escolhendo um dos formulários:

| Formulário | Vira |
|---|---|
| Novo evento | um evento em `/eventos` |
| Nova conquista | um card no Hall da Fama |
| Nova pesquisa de membro | um card em Projetos, com foto redonda, imagem e sólido escolhidos pela pessoa |
| Erro ou sugestão no site | só uma issue, para a diretoria resolver |

Quando alguém da diretoria aplica a etiqueta **`aprovado`**, um robô gera o arquivo e abre um pull request.
É só conferir e fazer o merge. Se o robô falhar (por exemplo, data no formato errado), ele comenta na issue.

### 3. Pelo código

```sh
npm install
npm run dev       # abre em http://localhost:4321 e atualiza enquanto você edita
npm run build     # gera o site final em dist/
```

## Onde fica cada coisa

| O quê | Arquivo |
|---|---|
| Eventos | `src/content/eventos/*.md` |
| Encontros de estudo | `src/content/encontros/*.md` |
| Hall da Fama | `src/content/conquistas/*.md` |
| Projetos da liga (com texto da página) | `src/content/projetos/*.md` |
| Pesquisa dos membros | `src/content/pesquisas/*.md` |
| Edições da Gradiente | `src/content/edicoes/*.md` + PDF em `public/gradiente/` |
| Diretoria | `src/content/pessoas.yml` |
| Linha do tempo | `src/content/historia.yml` |
| E-mail, Instagram, número de membros etc. | `src/data/site.json` |
| Cores e fontes | `src/styles/global.css` |
| Logos | `src/assets/marca/` |

Eventos com data no futuro aparecem em "Próximos"; os que já passaram vão para "Já passaram" sozinhos
(o site é regerado toda segunda-feira para isso).

Os sólidos disponíveis para projetos e pesquisas são: `cubo`, `octaedro`, `tetraedro`, `tesseract`, `prisma` e `estrela`.
Na Gradiente cada seção tem o seu: Panorama (cubo), Horizonte (octaedro), Fronteira (tesseract), Perspectiva (octaedro estrelado).

## Primeira publicação (uma vez só)

1. Crie o repositório no GitHub (de preferência numa organização do LEARN) e envie esta pasta.
2. Em **Settings → Pages**, em *Source*, escolha **GitHub Actions**.
3. Crie as etiquetas **`aprovado`**, `conteúdo`, `evento`, `conquista`, `pesquisa` e `site` em **Issues → Labels**.
4. Em **Settings → Actions → General**, marque *Allow GitHub Actions to create and approve pull requests*.
5. Para usar o domínio próprio (www.learn.com.br), configure-o em **Settings → Pages → Custom domain**.

## Antes de publicar

- Textos de Reuniões, Participe e Gradiente ficam em **Textos das páginas** no painel; cada bloco só aparece no site depois de preenchido.
- Nomes e fotos de membros só com autorização de cada pessoa.
- A fonte oficial do manual (TT Commons Pro) é paga; o site usa Readex Pro, a alternativa indicada no manual.
