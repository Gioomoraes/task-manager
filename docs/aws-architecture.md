# Arquitetura AWS Well-Architected — Task Manager

## Visão Geral do Projeto Atual

| Componente     | Tecnologia Atual                |
| -------------- | ------------------------------- |
| Runtime        | Bun                             |
| Framework      | Elysia (REST API)               |
| Frontend       | React 19 + Tailwind CSS 4 (SPA) |
| Banco de Dados | SQLite (arquivo local)          |
| Build          | Bun bundler + Tailwind CLI      |

## Arquitetura Proposta na AWS

```
                    ┌─────────────────────────────────────────────────┐
                    │                   CloudFront                     │
                    │            (CDN + HTTPS + Cache)                 │
                    └──────────┬──────────────────┬───────────────────┘
                               │                  │
                    /assets/*  │                  │  /api/*
                               ▼                  ▼
                    ┌──────────────────┐  ┌──────────────────────────┐
                    │    S3 Bucket     │  │  Application Load        │
                    │  (Static Files)  │  │  Balancer (ALB)          │
                    └──────────────────┘  └────────────┬─────────────┘
                                                       │
                                                       ▼
                                          ┌────────────────────────┐
                                          │   ECS Fargate Service  │
                                          │   (Container Bun +     │
                                          │    Elysia API)         │
                                          └────────────┬───────────┘
                                                       │
                                                       ▼
                                          ┌────────────────────────┐
                                          │  Aurora Serverless v2   │
                                          │  (PostgreSQL)           │
                                          └────────────────────────┘
```

## Pilares do Well-Architected Framework

### 1. Excelência Operacional

- **Infrastructure as Code**: Todo provisionamento via AWS CDK (Python)
- **Observabilidade**: CloudWatch Logs + Container Insights no ECS
- **CI/CD**: CodePipeline com build automático da imagem Docker
- **Health checks**: ALB health checks no endpoint `/api/priorities`

### 2. Segurança

- **Rede**: VPC com subnets públicas (ALB) e privadas (ECS + Aurora)
- **HTTPS**: Certificado ACM no CloudFront e ALB
- **Secrets**: Credenciais do banco no AWS Secrets Manager
- **IAM**: Roles com least privilege para ECS Task
- **Security Groups**: ALB → ECS (porta 3000), ECS → Aurora (porta 5432)

### 3. Confiabilidade

- **Multi-AZ**: ECS tasks distribuídas em 2+ AZs
- **Aurora Serverless v2**: Failover automático multi-AZ
- **Auto Scaling**: ECS Service Auto Scaling baseado em CPU/memória
- **CloudFront**: Cache de assets estáticos com fallback

### 4. Eficiência de Performance

- **CloudFront**: Cache global para assets estáticos (JS, CSS, fontes)
- **Fargate**: Sem overhead de gerenciar EC2, escala sob demanda
- **Aurora Serverless v2**: Escala automaticamente de 0.5 a 16 ACUs
- **S3**: Servir frontend estático sem carga no backend

### 5. Otimização de Custos

- **Fargate Spot**: Usar para ambientes de dev/staging (até 70% desconto)
- **Aurora Serverless v2**: Paga apenas pelo uso real (escala a zero em dev)
- **CloudFront**: Reduz tráfego no ALB com cache
- **S3**: Custo mínimo para hosting de assets estáticos

## Mudanças Necessárias no Código

### 1. Migrar SQLite → PostgreSQL

O SQLite não suporta múltiplas instâncias concorrentes. Para rodar em containers escaláveis, precisamos migrar para PostgreSQL (Aurora Serverless v2).

### 2. Separar Frontend do Backend

Atualmente o Elysia serve os arquivos estáticos. Na AWS, o frontend vai para S3 + CloudFront, e o backend fica apenas com a API.

### 3. Dockerfile para o Backend

```dockerfile
FROM oven/bun:1-alpine

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production

COPY src/ ./src/
COPY tsconfig.json ./

EXPOSE 3000
CMD ["bun", "run", "src/server.ts"]
```

### 4. Variáveis de Ambiente

```env
DATABASE_URL=postgresql://user:pass@aurora-endpoint:5432/taskmanager
PORT=3000
```

## Estimativa de Custos (us-east-1, ambiente pequeno)

| Serviço                                | Estimativa Mensal |
| -------------------------------------- | ----------------- |
| ECS Fargate (0.25 vCPU, 0.5GB, 1 task) | ~$9               |
| Aurora Serverless v2 (0.5 ACU mínimo)  | ~$43              |
| ALB                                    | ~$16              |
| CloudFront (10GB transfer)             | ~$1               |
| S3 (hosting estático)                  | < $1              |
| **Total estimado**                     | **~$70/mês**      |

## Alternativa Mais Econômica (para começar)

Se o custo é uma preocupação para um projeto inicial:

```
CloudFront → S3 (frontend)
CloudFront → ALB → ECS Fargate (1 task, API)
                      → EFS (SQLite file)
```

Usando EFS com SQLite em uma única task Fargate, o custo cai para ~$30/mês, mas sem escalabilidade horizontal do banco.

## Próximos Passos

1. **Criar o projeto CDK** com a estrutura de infraestrutura
2. **Criar o Dockerfile** para containerizar o backend
3. **Adaptar o código** para usar PostgreSQL (ou manter SQLite com EFS)
4. **Configurar CI/CD** para deploy automático

Quer que eu implemente alguma dessas etapas?
