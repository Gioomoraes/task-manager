# 📋 Task Manager — Kanban Board

Aplicação de gerenciamento de tarefas com interface Kanban, desenvolvida durante a **Imersão AWS: Cloud e IA Generativa com Kiro**.

## 🎯 Sobre o Projeto

Este projeto foi construído como parte da imersão prática sobre serviços AWS e desenvolvimento assistido por IA generativa utilizando o **Kiro** — um ambiente de desenvolvimento inteligente que auxilia no design, implementação e deploy de aplicações.

A aplicação é um gerenciador de tarefas estilo Kanban com funcionalidades de drag-and-drop, comentários e organização por status.

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| **Runtime** | [Bun](https://bun.sh) |
| **Backend** | [Elysia](https://elysiajs.com) (framework Bun-native) |
| **Frontend** | [React 19](https://react.dev) + [Tailwind CSS 4](https://tailwindcss.com) |
| **Banco de Dados** | SQLite (via `bun:sqlite`) |
| **Linguagem** | TypeScript (strict mode) |
| **Testes** | Bun Test + Happy DOM |
| **Formatação** | Prettier |

## 📁 Estrutura do Projeto

```
src/
├── client/          # React SPA (componentes, API client, hooks, estilos)
│   ├── components/  # Componentes React (KanbanBoard, TaskCard, etc.)
│   ├── hooks/       # Custom hooks (drag-and-drop, notificações)
│   └── utils/       # Utilitários do frontend
├── db/              # Schema e inicialização do banco de dados
├── routes/          # Módulos de rotas Elysia (tasks, comments, meta)
├── utils/           # Helpers do backend
└── server.ts        # Entry point do servidor
public/              # Assets estáticos (gerados pelo build)
test/                # Testes automatizados
docs/                # Documentação de arquitetura
```

## 🚀 Como Executar

### Pré-requisitos

- [Bun](https://bun.sh) instalado (v1.0+)

### Instalação

```bash
# Clonar o repositório
git clone https://github.com/Gioomoraes/task-manager.git
cd task-manager

# Instalar dependências
bun install

# Iniciar em modo desenvolvimento
bun run dev
```

A aplicação estará disponível em `http://localhost:3000`.

### Testes

```bash
bun test
```

## ✨ Funcionalidades

- ✅ Quadro Kanban com colunas de status (To Do, In Progress, Done)
- ✅ Drag-and-drop para mover tarefas entre colunas
- ✅ Criação, edição e exclusão de tarefas
- ✅ Sistema de comentários por tarefa
- ✅ Interface responsiva com Tailwind CSS
- ✅ Suporte a touch para dispositivos móveis
- ✅ Notificações de feedback ao usuário
- ✅ Acessibilidade (status announcer, diálogos de confirmação)

## ☁️ Arquitetura AWS (Proposta)

Como parte da imersão, foi desenhada uma arquitetura serverless para deploy na AWS:

- **Amazon S3 + CloudFront** — Hosting do frontend React
- **API Gateway + AWS Lambda** — Backend serverless
- **Amazon DynamoDB** ou **Aurora Serverless v2** — Banco de dados gerenciado
- **AWS Secrets Manager** — Gerenciamento de credenciais
- **AWS WAF** — Proteção contra ataques

Detalhes completos em [`docs/aws-architecture.md`](docs/aws-architecture.md).

## 🤖 Desenvolvido com Kiro

Este projeto utiliza o [Kiro](https://kiro.dev) como ambiente de desenvolvimento com IA generativa, incluindo:

- **Specs** — Documentação estruturada de requisitos, design e tarefas
- **Hooks** — Automações de code review, formatação e segurança
- **Steering** — Convenções de projeto aplicadas automaticamente
- **Agentes customizados** — Revisão de segurança e TypeScript

## 📝 Licença

Projeto desenvolvido para fins educacionais durante a Imersão AWS.

---

Feito com ☕ e IA generativa durante a **Imersão AWS: Cloud e IA Generativa com Kiro**
