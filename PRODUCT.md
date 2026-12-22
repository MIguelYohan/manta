# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Estudantes e estagiários em busca de oportunidades de emprego e estágio, que se candidatam a vagas em diferentes plataformas de recrutamento e precisam acompanhar vários processos seletivos ao mesmo tempo.

## Product Purpose

O Manta é um gerenciador de candidaturas de emprego que centraliza e organiza vagas de diferentes plataformas de recrutamento em um único ambiente. Permite cadastrar candidaturas, acompanhar o status de cada processo seletivo, organizar prioridades, registrar anotações e manter referências de currículo. O sucesso significa que o usuário tem controle claro sobre seus processos seletivos, sabendo quais merecem mais atenção e em que etapa cada um está.

## Positioning

Centralizar vagas de várias plataformas de recrutamento em um único ambiente, com integrações planejadas para obter automaticamente informações das vagas quando tecnicamente viável.

## Operating Context

O usuário acessa o Manta pelo navegador, autentica-se e gerencia suas candidaturas em um dashboard. O fluxo inclui cadastrar uma candidatura, editar informações diretamente no cartão ou pelo modal, atualizar status, reorganizar prioridades por arrastar e soltar e consultar ou excluir candidaturas. Atualmente o cadastro e login suportam Google OAuth e e-mail/senha.

## Capabilities and Constraints

- Cada candidatura pertence a um único usuário; nenhum usuário pode consultar ou modificar candidaturas de terceiros.
- Operações de candidaturas: criar, consultar, atualizar, excluir, filtrar por status e empresa, ordenar por data de criação ou prioridade.
- Status previstos: Em andamento, Aguardando retorno, Esperando entrevista, Em entrevista, Aprovado, Reprovado e Desistência.
- Prioridades gerenciadas como ordenação ordinal (`#1`, `#2`, ...) via drag & drop.
- Campos atuais da candidatura: empresa, descrição (usada temporariamente como título do cargo), URL da vaga, status, prioridade, URL do currículo, anotações e tags especiais.
- Upload e gerenciamento de arquivos de currículo ainda não implementados; armazena-se apenas uma URL.
- Integrações com plataformas de recrutamento ainda não implementadas; viabilidade depende das APIs e permissões oferecidas por cada plataforma.
- Stack: Node.js, Express, MongoDB, Prisma e React; backend organizado em camadas (models, routes, validators, controllers, middlewares, services, config).
- Autenticação híbrida (Google OAuth / OpenID Connect e e-mail/senha) com JWT próprio do Manta em cookie `HttpOnly` ou Bearer.
- Decisões ainda pendentes: tipos de status, modelo de prioridades e integração com plataformas externas.

## Brand Commitments

Nome: Manta.

## Evidence on Hand

- `CONTEXT.md` — visão geral, regras de negócio, arquitetura e estado atual do desenvolvimento.
- Código-fonte do backend em `src/` e do frontend em `frontend/`.
- Design de referência mencionado em `CONTEXT.md`: `Cartão de Candidatura Manta.png`.
- Não há depoimentos, dados de uso, cases ou materiais de marketing reais; não fabricar.

## Product Principles

- Centralizar em um só lugar as candidaturas vindas de diferentes plataformas.
- Dar controle e clareza sobre prioridades e etapas de cada processo seletivo.
- Isolar rigorosamente os dados de cada usuário.
- Manter arquitetura em camadas e a stack Node/Express/Prisma/MongoDB/React.
