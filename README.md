# Site do LEARN

Site da Liga de Estudos de Aprendizado de Máquina e Redes Neurais (IME-USP), publicado no GitHub Pages.
Feito com [Astro](https://astro.build): todo o conteúdo fica em arquivos de texto dentro de `src/content/`,
e o site é gerado e publicado sozinho a cada mudança.

## Como editar o site

Há três jeitos, do mais fácil ao mais técnico.

### 1. Pelo painel (diretoria)

1. Entre em **https://app.pagescms.org** com sua conta do GitHub.
2. Abra este repositório. Aparece um menu com Eventos, Reuniões, Hall da Fama, Projetos, Pesquisa, Gradiente, Integrantes, História e Configurações.
3. Edite ou crie o que precisar e clique em **Salvar**.
4. Em cerca de um minuto o site está atualizado (acompanhe na aba **Actions** do repositório).

Fotos e imagens são enviadas pelo próprio painel e ficam em `public/uploads/`. PDFs da Gradiente ficam em `public/gradiente/`.

### 2. Por issue (qualquer membro)

Quem não tem acesso ao repositório pode sugerir conteúdo em **Issues → New issue**, escolhendo um dos formulários:

| Formulário | Vira |
|---|---|
| Novo evento | um evento em `/eventos` |
| Nova conquista | um card no Hall da Fama (pode ser ligado a uma pesquisa, que então mostra a conquista no próprio card) |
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
| Reuniões | `src/content/encontros/*.md` |
| Hall da Fama | `src/content/conquistas/*.md` |
| Projetos do grupo (com texto da página) | `src/content/projetos/*.md` |
| Pesquisa dos membros | `src/content/pesquisas/*.md` |
| Edições da Gradiente | `src/content/edicoes/*.md` + PDF em `public/gradiente/` |
| Integrantes | `src/content/pessoas.yml` |
| Linha do tempo | `src/content/historia.yml` |
| E-mail, Instagram, número de membros etc. | `src/data/site.json` |
| Cores e fontes | `src/styles/global.css` |
| Logos | `src/assets/marca/` |

Eventos com data no futuro aparecem em "Próximos"; os que já passaram vão para "Já passaram" sozinhos
(o site é regerado todo dia de manhã para isso).

Projetos **recorrentes** (Crash Course, LEARN Talks, Gradiente) têm um card só em Projetos; as edições ficam na página do projeto.
Turmas do Crash Course vão na lista "Edições" do próprio projeto. Cada LEARN Talk é um evento com "Faz parte de um projeto
recorrente?" = LEARN Talks, e aparece em Eventos e na página do projeto, onde as palestras de um mesmo ano formam uma edição. Se a edição é próxima, está em curso ou já foi,
o site calcula pelas datas. Para um novo projeto recorrente com edições-evento, acrescente-o à lista desse campo em
`.pages.yml` e em `.github/ISSUE_TEMPLATE/1-evento.yml`.

Os sólidos disponíveis para projetos e pesquisas são: `cubo`, `octaedro`, `tetraedro`, `tesseract`, `prisma` e `estrela`.
Na Gradiente cada seção tem o seu: Panorama (cubo), Horizonte (octaedro), Fronteira (tesseract), Perspectiva (octaedro estrelado).
