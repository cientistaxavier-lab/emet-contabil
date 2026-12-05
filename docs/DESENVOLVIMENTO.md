# Como rodar o Emet na sua máquina

Este guia é para quem pegou o projeto e quer **colocá-lo para funcionar** ou **modificá-lo**, mesmo sem experiência. Siga os passos na ordem. Se algo não funcionar, veja a seção [Problemas comuns](#problemas-comuns) no final.

Projeto disponibilizado por **Carlos Henrique**, estudante da **Unifatece** dos cursos de Sistemas de Informação e Ciências Contábeis (RA 403370).

---

## O que você vai precisar

| Ferramenta | Para que serve | Onde baixar |
|---|---|---|
| **Node.js 22 (LTS)** | Roda o projeto e instala as dependências | https://nodejs.org |
| **Git** | Baixa o projeto do GitHub | https://git-scm.com |
| **Um editor de código** (recomendo o VS Code) | Para ler e modificar os arquivos | https://code.visualstudio.com |
| **Um navegador atual** (Chrome, Edge ou Firefox) | Para abrir o sistema | |

O Node 18 ou mais novo também funciona, mas o projeto é testado com o **22**.

### Conferindo se já está instalado
Abra um terminal (no Windows: **Prompt de Comando** ou **PowerShell**; no Mac/Linux: **Terminal**) e rode:

```bash
node -v
npm -v
git --version
```

Cada comando deve mostrar um número de versão. Se aparecer "comando não encontrado", instale a ferramenta pelo site da tabela e **feche e abra o terminal de novo**.

---

## Opção 1: rodar no seu computador

### Passo 1. Baixar o projeto
```bash
git clone https://github.com/cientistaxavier-lab/emet-contabil.git
cd emet-contabil
```
O primeiro comando baixa a pasta do projeto. O segundo entra nela. **Todos os comandos seguintes devem ser rodados dentro dessa pasta.**

> Sem o Git? Na página do repositório, clique em **Code → Download ZIP**, extraia o arquivo e abra o terminal dentro da pasta extraída.

### Passo 2. Instalar as dependências
```bash
npm install
```
Isso baixa as bibliotecas que o projeto usa (React e Vite) para uma pasta chamada `node_modules`. Leva de 1 a 3 minutos na primeira vez. Avisos amarelos (`warn`) podem aparecer e não impedem nada. Só pare se aparecer `ERR!` em vermelho.

### Passo 3. Iniciar o sistema
```bash
npm run dev
```
O terminal vai mostrar algo como:

```
  VITE ready in 400 ms
  ➜  Local:   http://localhost:5173/
```

### Passo 4. Abrir no navegador
Acesse **http://localhost:5173** . A tela de login do Emet aparece.

1. Digite qualquer nome (o login é só visual).
2. Na tela inicial, clique em **Carregar exemplo: Lucro Presumido** (ou **Simples Nacional**) para ter uma empresa já preenchida, e confirme.

Para **parar** o sistema, volte ao terminal e aperte **Ctrl + C**.

Enquanto o `npm run dev` estiver rodando, qualquer arquivo que você salvar atualiza a página sozinho.

---

## Opção 2: rodar no GitHub Codespaces (sem instalar nada)

Útil se você não pode instalar programas no computador.

1. Abra a página do repositório no GitHub (ou do seu fork).
2. Clique em **Code → Codespaces → Create codespace on main**.
3. Aguarde. O ambiente instala as dependências e inicia o sistema sozinho.
4. Quando aparecer o aviso da porta **5173**, clique em **Abrir no navegador**.

Se o sistema não abrir sozinho, no terminal do Codespaces rode `npm run dev`.

---

## Comandos que você vai usar

| Comando | O que faz |
|---|---|
| `npm run dev` | Inicia o sistema para desenvolvimento, com atualização automática. |
| `npm test` | Roda os testes do motor contábil. Rápido e sem navegador. Deve terminar com `ok` em todas as linhas. |
| `npm run build` | Gera a versão final na pasta `dist/`. |
| `npm run preview` | Abre a versão final (`dist/`) para você conferir como ficará publicada. Rode `npm run build` antes. |
| `npm run test:e2e` | Teste completo no navegador. Veja a observação abaixo. |

**Sobre o `test:e2e`:** ele usa um navegador automático. Na primeira vez, rode antes:
```bash
npx playwright install chromium
```
Esse teste é opcional para quem só quer rodar o sistema.

---

## Entendendo as pastas

```
emet-contabil/
├─ index.html              página de entrada
├─ vite.config.js          configuração; lista a ordem dos arquivos do sistema
├─ package.json            nome do projeto, comandos e dependências
├─ src/
│  ├─ main.jsx, App.jsx    entrada em React e controle do login
│  ├─ components/          Login, logo, barra de abas e barra de status (React)
│  ├─ engine/              o "cérebro": regras contábeis, fiscais e de folha
│  ├─ ui/                  as telas (painel, vendas, fiscal, folha, Academia...)
│  └─ styles/emet.css      cores, fontes e aparência
├─ tests/                  testes automáticos
└─ docs/                   documentação
```

Onde mexer, por assunto:

| Quero mexer em... | Arquivo |
|---|---|
| Cores, fontes e aparência | `src/styles/emet.css` |
| Banco de questões do CRC | `src/engine/bank.js` |
| Glossário, textos de ajuda e tour | `src/engine/docs.js` |
| Tabelas (IRPF, MEI) e calculadoras | `src/engine/core8.js` |
| Obrigações simuladas (ECD, ECF, Reinf...) | `src/engine/core7.js` |
| Rotina do dia | `src/engine/core9.js` |
| Telas da Academia | `src/ui/ui3.js` e `src/ui/ui7.js` |
| Login, logo e barra de abas | `src/components/` |

### Uma particularidade importante
Os arquivos de `src/engine` e `src/ui` **compartilham as mesmas variáveis** e são juntados em uma ordem específica, definida na lista `ORDER` do arquivo `vite.config.js`. Por isso:

- Se você **criar um arquivo novo** em `engine/` ou `ui/`, precisa **adicioná-lo à lista `ORDER`**, senão ele não entra no sistema.
- A ordem importa: um arquivo só pode usar o que foi definido nos arquivos que vêm antes dele (ou dentro de funções chamadas depois).

O guia [`MIGRACAO.md`](MIGRACAO.md) explica como mover as telas aos poucos para componentes React.

---

## Como modificar com segurança

1. **Crie uma cópia sua do projeto** (um *fork*): na página do repositório, clique em **Fork**. Assim você mexe à vontade sem afetar o original.
2. Crie um ramo para a sua mudança:
   ```bash
   git checkout -b minha-mudanca
   ```
3. Rode `npm run dev` e faça a alteração, salvando os arquivos. A página atualiza sozinha.
4. Antes de enviar, rode:
   ```bash
   npm test
   npm run build
   ```
   Se os dois terminarem sem erro, está seguro.
5. Envie para o seu fork:
   ```bash
   git add -A
   git commit -m "Descreva o que você mudou"
   git push origin minha-mudanca
   ```

---

## Onde ficam os dados

Tudo fica no **navegador** de quem usa (`localStorage`), neste endereço e neste navegador. Isso significa que:

- Cada pessoa vê só os seus dados. Não há servidor nem banco compartilhado.
- Trocar de navegador ou de porta (por exemplo `5173` para `4173`) mostra um sistema **vazio**.
- Para **zerar tudo**, abra as ferramentas do navegador (**F12**), vá em **Aplicativo (Application) → Armazenamento local** e apague as chaves que começam com `emet.`.
- Para **guardar ou levar** seus dados, use o backup em **Gestão → Dados → Exportar meus dados (.json)**.

Alguns recursos dependem do ambiente do Claude e ficam indisponíveis fora dele, sem quebrar o resto: gerar questões novas com IA, o professor e o envio real de arquivos no portal do cliente. O banco de questões offline e o download de arquivos funcionam normalmente.

---

## Publicar no GitHub Pages (opcional)

1. No seu repositório, abra **Settings → Pages**.
2. Em **Source**, escolha **GitHub Actions**.
3. A cada envio para a `main`, o arquivo `.github/workflows/deploy.yml` roda os testes, gera o build e publica. Acompanhe na aba **Actions**.
4. O endereço fica no formato `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

---

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `node` ou `npm` "não é reconhecido" | Node não instalado, ou o terminal foi aberto antes da instalação | Instale o Node e **feche e abra o terminal** de novo. |
| `npm install` falha com `ERR!` | Pasta errada, sem internet ou versão antiga do Node | Confirme que está na pasta do projeto (`ls` ou `dir` mostra `package.json`), cheque a internet e use o Node 22. |
| `npm install` dá erro de permissão (`EACCES`) | Pasta protegida | Coloque o projeto em uma pasta sua (como Documentos), não em pastas do sistema. |
| `Port 5173 is already in use` | Outro programa (ou outro Emet aberto) usa a porta | Feche o outro terminal com Ctrl + C, ou o Vite escolhe outra porta e mostra o novo endereço. |
| Página em branco | Erro no código | Aperte **F12** → aba **Console** e veja a mensagem em vermelho. |
| Abri o `index.html` com duplo clique e não funciona | O sistema precisa de um servidor local | Use `npm run dev` (ou `npm run build` seguido de `npm run preview`). |
| Mudei um arquivo e nada acontece | Arquivo novo fora da lista `ORDER` | Adicione-o em `vite.config.js`. |
| Sumiu tudo que eu tinha feito | Mudou de navegador, porta ou limpou os dados | Os dados ficam no navegador. Restaure um backup exportado antes. |
| `npm run test:e2e` falha ao abrir o navegador | Navegador de teste não instalado | Rode `npx playwright install chromium`. |
| No Windows, `npm` bloqueado no PowerShell | Política de execução de scripts | Use o **Prompt de Comando** (cmd) no lugar do PowerShell. |

---

## Licença

Código sob licença MIT (veja o arquivo `LICENSE` na raiz). O nome "Emet", a logo e a identidade visual são do autor e não estão cobertos pela licença.

Dúvidas e sugestões: abra uma *issue* na página do repositório.
