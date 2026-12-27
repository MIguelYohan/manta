# Manta — Gerenciador de Candidaturas de Emprego

![Dashboard do Manta](docs/images/dashboard.png)

O **Manta** é uma aplicação full-stack para centralização e gerenciamento de candidaturas de emprego. O projeto permite acompanhar processos seletivos de diferentes plataformas em um único ambiente, com controle de status, ordenação visual de prioridades, anotações rápidas e autenticação híbrida.

---

## Sumário

- [Visão Geral e Decisões de Projeto](#visão-geral-e-decisões-de-projeto)
- [Arquitetura do Backend](#arquitetura-do-backend)
  - [Modelagem do Banco de Dados](#modelagem-do-banco-de-dados)
  - [Comunicação com o Banco e Isolamento de Dados](#comunicação-com-o-banco-e-isolamento-de-dados)
  - [Estrutura de Rotas e Middlewares](#estrutura-de-rotas-e-middlewares)
  - [Camada de Validação](#camada-de-validação)
  - [Autenticação Híbrida e Integração com Google OAuth](#autenticação-híbrida-e-integração-com-google-oauth)
- [Frontend e Experiência do Usuário](#frontend-e-experiência-do-usuário)
- [Estrutura do Repositório](#estrutura-do-repositório)
- [Como Inicializar o Projeto](#como-inicializar-o-projeto)

---

## Visão Geral e Decisões de Projeto

Toda a concepção da arquitetura, escolha de stack e modelagem de dados foi definida diretamente por mim, sem delegar decisões estruturais ou de modelagem exclusivamente a modelos de IA.

No desenvolvimento da interface, utilizei skills como **impeccable** para refinamento visual e contextualização da UI como apoio durante a implementação, mantendo o controle completo sobre a estrutura das páginas, fluxos de navegação e usabilidade.

---

## Arquitetura do Backend

O backend foi construído em **Node.js (ESM)** com **Express 5**, organizado em camadas com responsabilidades bem definidas (`routes`, `middlewares`, `validators`, `controllers`, `models`, `services` e `config`).

### Modelagem do Banco de Dados

A persistência utiliza **MongoDB** com **Prisma ORM** ([`prisma/schema.prisma`](prisma/schema.prisma)), modelada em duas entidades principais:

- **`User`**:
  - `id` (`ObjectId`), `googleId` (único e opcional), `email` (único), `password` (opcional, hash `bcryptjs`), `name`, `picture`, `createdAt`, `updatedAt`.
  - Relacionamento `1:N` com `Application`.
- **`Application`**:
  - `id` (`ObjectId`), `userId` (`ObjectId` indexado), `company`, `description`, `url`, `status` (padrão `IN_PROGRESS`), `priority` (inteiro ordinal, padrão `0`), `resumeUrl`, `notes`, `specialTags` (`String[]`), `createdAt`, `updatedAt`.

### Comunicação com o Banco e Isolamento de Dados

A camada de **Models** ([`src/models/`](src/models/)) encapsula todas as operações do Prisma sobre o MongoDB ([`src/config/prisma.js`](src/config/prisma.js)):

- **`ApplicationModel`** ([`src/models/application.js`](src/models/application.js)): todas as consultas (`findAll`, `findById`, `create`, `update`, `remove`, `count`) exigem `userId` autenticado, garantindo isolamento completo entre usuários — nenhum usuário consegue consultar, alterar ou remover candidaturas de terceiros.
- **`UserModel`** ([`src/models/user.js`](src/models/user.js)): gerencia busca por `id`, `googleId` e `email`, criação com senha e vínculo automático (`upsertByGoogle`) entre contas Google e contas já cadastradas por e-mail.

### Estrutura de Rotas e Middlewares

| Prefixo | Arquivo | Endpoints | Proteção |
| --- | --- | --- | --- |
| `/` | [`src/routes/public.routes.js`](src/routes/public.routes.js) | `GET /health` | Pública |
| `/auth` | [`src/routes/auth.routes.js`](src/routes/auth.routes.js) | `POST /register`, `POST /login`, `GET /google`, `GET /google/callback`, `GET /me`, `POST /logout` | `GET /me` protegido por `authMiddleware` |
| `/applications` | [`src/routes/application.routes.js`](src/routes/application.routes.js) | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` | Todas protegidas por `authMiddleware` |

O middleware [`authMiddleware`](src/middlewares/auth.middleware.js) implementa autenticação híbrida com fallback: extrai o token JWT primeiro do cookie `HttpOnly` (`req.cookies.token`) e, como fallback, do cabeçalho `Authorization: Bearer <token>`, injetando o usuário decodificado em `req.user`.

### Camada de Validação

Antes de chegar aos controllers e ao banco de dados, todas as requisições passam por validadores dedicados em [`src/validators/`](src/validators/) ([`application.validator.js`](src/validators/application.validator.js) e [`auth.validator.js`](src/validators/auth.validator.js)), garantindo a integridade, tipagem e higienização dos dados recebidos (como bloqueio de campos não permitidos, checagem de formatos e limites de preenchimento) antes de qualquer operação de persistência.

### Autenticação Híbrida e Integração com Google OAuth

O sistema suporta dois métodos de entrada que convergem para uma mesma sessão JWT emitida pelo Manta ([`src/services/jwt.service.js`](src/services/jwt.service.js)):

1. **E-mail e Senha**: cadastro e login convencionais com hash via `bcryptjs` (salt de 10 rounds).
2. **Google OAuth 2.0 / OpenID Connect** ([`src/services/googleAuth.service.js`](src/services/googleAuth.service.js)):
   - `GET /auth/google` gera a URL de consentimento via `google-auth-library`.
   - `GET /auth/google/callback` troca o `code` pelos tokens do Google, valida a identidade do usuário, cria ou vincula a conta no MongoDB via `upsertByGoogle` e define o cookie `HttpOnly` com o JWT do Manta antes de redirecionar para o frontend.

---

## Frontend e Experiência do Usuário

O frontend foi planejado seguindo padrões consolidados de aplicações SaaS modernas (dark theme, hierarquia visual clara e feedback imediato), com atenção especial à usabilidade:

### Tecnologias Utilizadas

- **React 19** e **Vite 8**
- **Lucide React** para iconografia consistente
- **Fetch API** centralizada em [`frontend/src/services/api.js`](frontend/src/services/api.js) com `credentials: 'include'` para tráfego automático dos cookies `HttpOnly`
- **HTML5 Drag and Drop API** + controles acessíveis por botões (`ChevronUp`/`ChevronDown`) para reordenação ordinal de prioridades (`#1`, `#2`, ...)
- **`IntersectionObserver`** para transição suave do header estático para barra flutuante com efeito glassmorphism
- **Elemento `<dialog>` nativo** para modais e caixas de confirmação acessíveis

### Estrutura de Páginas

- **Login & Cadastro** ([`Login.jsx`](frontend/src/pages/Login.jsx), [`Register.jsx`](frontend/src/pages/Register.jsx)): autenticação por e-mail/senha ou Google OAuth.
- **Dashboard** ([`Dashboard.jsx`](frontend/src/pages/Dashboard.jsx)): busca por empresa/cargo, filtros por status com contadores dinâmicos, grid de cartões ([`ApplicationCard.jsx`](frontend/src/components/ApplicationCard.jsx)) com edição de notas inline (salvamento automático no `onBlur`) e modal de criação/edição ([`ApplicationModal.jsx`](frontend/src/components/ApplicationModal.jsx)).
- **Perfil** ([`Profile.jsx`](frontend/src/pages/Profile.jsx)): visão da conta autenticada e resumo estatístico das candidaturas por status.

---

## Estrutura do Repositório

```text
manta/
├── docs/
│   └── images/
│       └── dashboard.png
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/       # ApplicationCard, ApplicationModal, AlertDialog
│       ├── pages/            # Login, Register, Dashboard, Profile
│       ├── services/         # Cliente HTTP (api.js)
│       ├── App.jsx
│       └── App.css
├── prisma/
│   └── schema.prisma         # Modelos User e Application (MongoDB)
├── src/
│   ├── config/               # Instância do Prisma Client
│   ├── controllers/          # Fluxo HTTP (auth e applications)
│   ├── middlewares/          # authMiddleware (Cookie HttpOnly + Bearer)
│   ├── models/               # Operações Prisma isoladas por usuário
│   ├── routes/               # Rotas públicas, auth e applications
│   ├── services/             # Google OAuth e JWT
│   ├── tests/                # Testes básicos de usuário, auth e candidaturas
│   └── validators/           # Validação e sanitização de entradas
├── .env.example
├── package.json
└── server.js
```

---

## Como Inicializar o Projeto

### Pré-requisitos

- **Node.js** (v18+ recomendado)
- Banco **MongoDB** (local ou MongoDB Atlas)
- Credenciais OAuth 2.0 no **Google Cloud Console** (para login com Google)

### 1. Clonar o repositório e instalar dependências

```bash
git clone https://github.com/SEU_USUARIO/manta.git
cd manta

# Instala as dependências do backend
npm install

# Instala as dependências do frontend
npm --prefix frontend install
```

### 2. Configurar as variáveis de ambiente

Crie o arquivo `.env` na raiz do projeto a partir do `.env.example`:

```bash
cp .env.example .env
```

Preencha as variáveis definidas em [`.env.example`](.env.example) e adicione o segredo JWT exigido pelo serviço de autenticação ([`jwt.service.js`](src/services/jwt.service.js)):

```env
# MongoDB
DATABASE_URL="mongodb+srv://usuario:senha@cluster0.exemplo.mongodb.net/manta?retryWrites=true&w=majority"

# Google Cloud Console (OAuth 2.0)
GOOGLE_CLIENT_ID="seu_google_client_id"
GOOGLE_CLIENT_SECRET="seu_google_client_secret"
GOOGLE_REDIRECT_URI="http://localhost:3030/auth/google/callback"

# URL do Frontend (CORS e redirecionamento OAuth)
FRONTEND_URL="http://localhost:5173"

# JWT (obrigatório para assinatura e validação dos tokens)
JWT_SECRET="sua_chave_secreta_forte_aqui"
# Opcionais:
# JWT_EXPIRES_IN="7d"
# PORT=3030
```

> **Dica (Google Cloud Console):** cadastre `http://localhost:3030/auth/google/callback` nos **URIs de redirecionamento autorizados** do seu cliente OAuth 2.0.

### 3. Gerar o Prisma Client e sincronizar o MongoDB

```bash
npx prisma generate
npx prisma db push
```

### 4. Executar a aplicação

Em dois terminais separados (na raiz do projeto):

```bash
# Terminal 1 — Backend (http://localhost:3030)
npm run dev
```

```bash
# Terminal 2 — Frontend (http://localhost:5173)
npm run frontend
```
