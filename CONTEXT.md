# Manta — Job Application Manager

## 1. Visão Geral

### Objetivo

O Manta é um gerenciador de candidaturas de emprego que permite centralizar e organizar vagas de diferentes plataformas de recrutamento em um único ambiente.

O objetivo é proporcionar ao usuário maior controle sobre seus processos seletivos, permitindo acompanhar o andamento de cada candidatura, organizar prioridades e armazenar informações relevantes sobre as vagas.

### Funcionalidades principais

Cada usuário poderá:

- Cadastrar novas candidaturas.
- Anexar currículos às candidaturas.
- Atualizar o status de cada processo seletivo.
- Organizar candidaturas por prioridade.
- Adicionar anotações individuais às candidaturas.
- Consultar e editar as informações de suas candidaturas.
- Excluir candidaturas.

### Integração com plataformas externas

Uma funcionalidade planejada é a integração com diferentes plataformas de recrutamento.

Quando tecnicamente possível, o sistema deverá conseguir obter automaticamente informações de uma vaga, como:

- Descrição da vaga.
- Nome da empresa.
- Salário proposto.
- Requisitos e qualificações.
- Link original da candidatura.

A viabilidade dessas integrações dependerá da disponibilidade de APIs públicas, permissões e mecanismos de acesso oferecidos pelas plataformas.

---

## 2. Funcionamento do Sistema

### Usuários

Cada usuário possui uma conta individual, autenticada por meio do Google OAuth.

Os dados de cada usuário são armazenados no MongoDB.

### Candidaturas

Cada candidatura pertence a um único usuário.

O usuário possui permissões para:

- Criar candidaturas.
- Consultar suas próprias candidaturas.
- Atualizar informações das candidaturas.
- Excluir candidaturas.

Nenhum usuário poderá consultar ou modificar candidaturas pertencentes a outros usuários.

### Status das candidaturas

Cada candidatura possui um status que representa seu estágio atual no processo seletivo.

Status inicialmente previstos:

- Em andamento.
- Aguardando retorno.
- Esperando entrevista.
- Em entrevista.
- Aprovado.
- Reprovado.
- Desistência.

A lista poderá ser modificada conforme as necessidades do sistema.

### Prioridades

O usuário poderá organizar suas candidaturas por prioridade, permitindo identificar quais processos seletivos merecem maior atenção.

### Anotações

Cada candidatura poderá possuir anotações próprias, permitindo registrar informações importantes sobre conversas, entrevistas e etapas do processo seletivo.

### Currículos

O usuário poderá anexar um currículo a cada candidatura, mantendo uma referência ao documento utilizado naquele processo seletivo.

---

## 3. Usuários e Autenticação

### Cadastro e identificação

Cada usuário terá uma conta individual autenticada exclusivamente por meio do Google OAuth.

O sistema utilizará as informações fornecidas pelo Google para identificar e cadastrar os usuários.

O identificador único da conta Google (`sub`) será utilizado para vincular a identidade externa ao usuário armazenado no MongoDB.

Informações inicialmente armazenadas:

- Identificador Google (`googleId`).
- E-mail.
- Nome.
- Foto de perfil.
- Data de criação da conta.

### Autenticação

O processo de autenticação utilizará:

- Google OAuth / OpenID Connect para autenticação e identificação dos usuários.
- JWT (JSON Web Token) próprio do Manta para identificar usuários autenticados nas requisições à API.
- Verificação dos tokens JWT nas rotas protegidas.

O backend será responsável por validar a identidade fornecida pelo Google, identificar ou cadastrar o usuário e emitir seu próprio token de autenticação.

### Segurança

- Não haverá armazenamento de senhas locais.
- As credenciais e tokens recebidos do Google deverão ser validados adequadamente.
- Tokens JWT deverão ser validados antes de permitir acesso aos recursos protegidos.
- Os dados recebidos pela API deverão passar por validação.
- O acesso às candidaturas deverá respeitar a propriedade de cada usuário.
- Informações sensíveis não deverão ser expostas nas respostas da API.

---

## 4. Tecnologias

| Tecnologia | Responsabilidade                      |
| ---------- | ------------------------------------- |
| Node.js    | Ambiente de execução do backend     |
| Express    | Construção da API HTTP              |
| MongoDB    | Persistência dos dados               |
| Prisma     | ORM e acesso ao banco de dados        |
| React      | Construção da interface do usuário |

---

## 5. Arquitetura do Backend

A API será organizada em camadas com responsabilidades específicas.

### Models

Responsáveis pela comunicação com o banco de dados e execução das consultas necessárias.

Exemplos de operações:

- `findAll`
- `findById`
- `findByEmail`
- `exists`
- `create`
- `update`
- `delete`

Os Models utilizarão o Prisma para executar as operações no MongoDB.

### Routes

Responsáveis pela organização dos endpoints da API.

Cada conjunto de rotas deverá representar um recurso ou domínio do sistema.

Exemplos:

- Rotas de usuários.
- Rotas de autenticação.
- Rotas de candidaturas.

### Validators

Responsáveis por validar os dados recebidos nas requisições.

Exemplos:

- Campos obrigatórios.
- Formato de e-mail.
- Validação de identificadores.
- Estrutura dos dados enviados.
- Regras de preenchimento de candidaturas.

### Controllers

Responsáveis por controlar o fluxo das requisições HTTP e construir as respostas da API.

Recebem os dados validados, acionam as operações necessárias e retornam as respostas adequadas ao cliente.

### Outras camadas

A arquitetura poderá utilizar Middlewares para processos intermediários, como autenticação e autorização, e Services para centralizar regras de negócio quando necessário.

---

## 6. Estrutura Inicial do Projeto

```text
manta/
│
├── backend/
│   ├── src/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── validators/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── services/
│   │   ├── config/
│   │   └── app.js
│   │
│   ├── prisma/
│   │   └── schema.prisma
│   │
│   ├── server.js
│   └── package.json
│
├── frontend/
│   └── ...
│
└── context.md
```

---

## 7. Estado Atual do Desenvolvimento

### Implementado

- Configuração do MongoDB e integração do Prisma com o banco de dados.
- Modelos de `User` e `Application`, incluindo o relacionamento entre usuário e candidaturas.
- Autenticação por Google OAuth / OpenID Connect.
- Criação e atualização automática do usuário a partir da identidade Google.
- Geração e validação de JWT próprio do Manta.
- Autenticação de rotas por cookie `HttpOnly` ou cabeçalho `Authorization: Bearer`.
- Endpoint de consulta do usuário autenticado (`GET /auth/me`) e logout (`POST /auth/logout`).
- API de candidaturas protegida, com criação, listagem, consulta individual, atualização e exclusão.
- Isolamento de candidaturas por usuário autenticado.
- Filtros de listagem por status e empresa, além de ordenação por data de criação ou prioridade.
- Validação dos dados de candidaturas, IDs MongoDB, URLs, status e prioridades.
- Testes manuais básicos para usuários, autenticação e candidaturas.

### Em desenvolvimento

- Interface React do usuário, inicialmente com telas simples para validar todos os fluxos do backend.

### Planejado

- **Evolução do Schema de Candidaturas (Campos do Cartão de Candidatura):**
  - No frontend, o cartão de candidatura foi implementado com atributos ricos e personalizáveis conforme o design (`Cartão de Candidatura Manta.png`). Os seguintes campos visuais foram adaptados e devem ser implementados de forma nativa no banco de dados e na API mais para frente:
    - `role` / `title` (Título do cargo, ex: "Desenvolvedor Full Stack" — temporariamente mapeado no campo `description`).
    - `tags` / `customTags` (Array de tags/badges personalizáveis: tecnologia, porte da empresa, etc.).
    - `workModel` (Modelo de trabalho: Home Office, Presencial, Híbrido).
    - `contractType` (Tipo de contrato: Tempo integral, Meio período, PJ, CLT).
    - `location` (Localização da vaga, ex: "Brasília - DF").
- **Upload e gerenciamento de arquivos de currículo (Supabase Storage):**
  - Middleware `multer` (`multipart/form-data` com `memoryStorage`) para separar o arquivo anexado (`req.file`) dos demais dados (`req.body`), com limite padronizado de **5 MB** e validação de tipos permitidos (`.pdf`, `.doc`, `.docx`).
  - Service dedicado (`storage.service.js`) utilizando `@supabase/supabase-js` conectado a um **bucket privado** no Supabase Storage, armazenando o *path* do objeto no campo `resumeUrl` do Prisma.
  - Compatibilidade de validação em `application.validator.js` para aceitar tanto `application/json` quanto `multipart/form-data`.
  - Geração de *Signed URL* temporária (`GET /applications/:id/resume`) para acesso seguro aos currículos no bucket privado.
  - Limpeza automática do arquivo no bucket ao excluir a candidatura (`DELETE /applications/:id`) ou ao substituir o currículo na atualização (`PUT /applications/:id`).
- **Interface do Dashboard e Header Flutuante:**
  - Header estático no topo com branding completo.
  - Header flutuante em ilha com glassmorphism ativado automaticamente via `IntersectionObserver` quando o scroll ultrapassa o header estático.
  - No estado flutuante, o texto `logo-text` é excluído mantendo a logo visual compacta e os controles de perfil/logout intactos.
- **Gerenciamento de Prioridades via Drag & Drop:**
  - As candidaturas agora utilizam ordenação ordinal (`#1`, `#2`, `#3`, ...) diretamente no grid.
  - A prioridade é reordenada arrastando e soltando os cartões (HTML5 Drag and Drop), sincronizando os números com a API.
  - O modal de criação/edição foi simplificado (removidos os campos manuais de prioridade, tecnologias 1 e 2, e notas — que agora são editadas exclusivamente direto no cartão).
- Evolução do gerenciamento de status.
- Sistema de anotações com registros individuais e histórico.
- Integrações com plataformas de recrutamento.

---

## 8. Decisões Pendentes

- Definir melhor os diferentes tipos de status
- Definir modelo de prioridades.
- Definir integração com plataformas externas.

---

## 9. Decisão Arquitetural: Upload de Currículos

### 1. Contexto e problema

Atualmente, o Manta utiliza `application/json` como formato padrão de comunicação entre frontend e backend.

Com a implementação do upload de currículos utilizando Object Storage (Supabase Storage), surgiu a necessidade de transportar arquivos binários através das requisições HTTP.

Existem dois formatos principais a considerar:

- `application/json`: formato utilizado atualmente para transportar os dados das candidaturas.
- `multipart/form-data`: permite transportar arquivos binários e campos de texto na mesma requisição, sem precisar converter o arquivo para Base64.

O principal problema arquitetural é decidir como integrar o upload de currículos sem introduzir complexidade desnecessária na comunicação entre frontend e backend.

### 2. Trade-offs envolvidos

- **Padronização**: manter um único formato de comunicação facilita a compreensão, manutenção e previsibilidade dos contratos da API.
- **Eficiência**: utilizar multipart evita a conversão do arquivo para Base64, reduzindo o tamanho do conteúdo transmitido em aproximadamente 33% em comparação com Base64.
- **Separação de responsabilidades**: separar o upload da criação da candidatura permite que cada operação tenha uma responsabilidade específica.
- **Complexidade**: múltiplos fluxos de comunicação podem exigir tratamentos diferentes no frontend e backend.
- **Requisições HTTP**: separar o upload da criação exige duas requisições e introduz a necessidade de tratar arquivos enviados que não foram associados a uma candidatura.

### 3. Alternativas consideradas

#### Opção 1 — Unificar todas as requisições em JSON

Todas as operações continuam utilizando `application/json`, inclusive a criação de candidaturas com currículo anexado. O arquivo precisaria ser convertido para Base64 antes de ser incluído no JSON.

- **Vantagens:**
  - Padronização completa do formato de comunicação.
  - Não exige Multer para interpretar multipart.
  - Mantém um único fluxo de processamento das requisições.
- **Desvantagens:**
  - A conversão para Base64 aumenta o tamanho do arquivo transmitido em aproximadamente 33%.
  - Introduz processamento adicional para codificação e decodificação.
  - Pode aumentar o consumo de memória durante o processamento.

#### Opção 2 — Criar uma rota independente para upload

Criar uma rota específica para receber e armazenar currículos, utilizando `multipart/form-data`.

Fluxo proposto:
1. Frontend envia o currículo para a rota de upload.
2. Backend recebe o arquivo através do Multer.
3. Backend envia o arquivo ao Supabase Storage.
4. Backend retorna a referência do arquivo em JSON.
5. Frontend utiliza essa referência na requisição de criação da candidatura, que continua utilizando `application/json`.

- **Vantagens:**
  - Mantém JSON como formato padrão das operações de negócio.
  - Separa completamente o gerenciamento de arquivos da criação de candidaturas.
  - Evita conversão para Base64.
  - Permite reutilizar a funcionalidade de upload em outras partes do sistema.
- **Desvantagens:**
  - Exige duas requisições HTTP para criar uma candidatura com currículo.
  - Exige tratamento de arquivos enviados, mas não associados a candidaturas.
  - Introduz uma etapa adicional no fluxo do frontend.

#### Opção 3 — Utilizar uma única rota com dois formatos de entrada

A mesma rota de criação de candidaturas aceita dois formatos:
- `application/json`: quando não existe currículo anexado.
- `multipart/form-data`: quando existe currículo anexado.

- **Vantagens:**
  - Apenas uma requisição HTTP para criar a candidatura.
  - Evita conversão para Base64.
  - Mantém o upload e a criação da candidatura em uma única operação.
- **Desvantagens:**
  - A rota precisa interpretar dois formatos diferentes de entrada.
  - O backend precisa tratar fluxos distintos de processamento.
  - O frontend precisa implementar duas formas de montar e enviar a requisição.
  - Aumenta a complexidade do contrato da API.

> **Observação:** os dois formatos dizem respeito ao corpo da requisição (`Content-Type`). A resposta do servidor pode continuar padronizada em JSON nas duas situações.
