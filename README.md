# LinkedIn Profile Ingestion — Arquitetura e Uso

Sistema de **ingestão em lote** de dados de perfil a partir de URLs, com filas, persistência, retries e logs. O código trata **coleta** como um módulo plugável (`providers`) para separar orquestração de estratégia de dados.

## Aviso legal e de produto (LinkedIn)

- O **LinkedIn proíbe scraping** não autorizado nos [Termos de Uso](https://www.linkedin.com/legal/user-agreement). Automatizar acesso a páginas para extrair dados de terceiros sem contrato/API aprovada expõe risco legal e técnico (bloqueios, CAPTCHA, contas banidas).
- A **API oficial** (LinkedIn Developer) oferece campos limitados e, em geral, **acesso a perfis de terceiros por URL pública não é um caso de uso suportado** como “catálogo aberto”. Integrações típicas usam OAuth e escopos com **consentimento do membro**.
- Este repositório prioriza **arquitetura escalável** e um **provider mock** para desenvolvimento. Para produção, alinhe com **Sales Navigator API**, **parcerias LinkedIn**, ou **fornecedores de dados licenciados** — não incluímos bypass de proteções anti-bot.

## Arquitetura (visão geral)

```mermaid
flowchart LR
  subgraph api [API HTTP]
    REST[Express]
  end
  subgraph queue [Fila]
    Bull[Bull + Redis]
  end
  subgraph workers [Workers]
    W[Profile Worker]
  end
  subgraph data [Dados]
    M[(MongoDB)]
  end
  subgraph ext [Coleta]
    P[Provider plugável]
  end
  REST -->|enqueue URLs| Bull
  Bull --> W
  W --> P
  W --> M
```

- **API**: recebe lote de URLs, cria jobs e devolve `jobId` / status.
- **Redis + Bull**: fila com concorrência configurável, backoff e retries.
- **Worker**: normaliza URL, chama provider, grava resultado e erros.
- **MongoDB**: jobs, resultados estruturados e histórico de falhas.
- **Provider**: troca implementação (mock, API oficial contratada, integração licenciada) sem alterar fila/worker.

## Tecnologias recomendadas

| Camada | Escolha neste projeto | Alternativas |
|--------|------------------------|--------------|
| Runtime | Node.js 20+ | Python 3.11+ + Celery |
| Fila | Bull (Redis) | BullMQ, RabbitMQ + amqp |
| Broker | Redis | RabbitMQ |
| DB | MongoDB | PostgreSQL + JSONB |
| HTTP API | Express | Fastify |
| Logs | Pino | Winston |

## Estratégia de coleta de dados

1. **Preferência: API oficial / produto licenciado**  
   Mapear campos disponíveis no produto contratado; armazenar `rawResponse` opcional para auditoria.

2. **URLs**  
   Normalizar para um formato canônico; validar host `linkedin.com` / `www.linkedin.com` e path de perfil.

3. **Rate limiting**  
   Token bucket ou fila com `concurrency` baixa + `delay` entre jobs no worker; respeitar cabeçalhos `Retry-After` quando aplicável.

4. **Retries**  
   Falhas transitórias: exponential backoff (já configurado no Bull). Falhas permanentes (4xx de política): não retentar infinitamente.

5. **Proxies / rotação de IP**  
   Se a política do fornecedor permitir: pool de proxies configurável via env; rotação por requisição ou por job (não implementado como scraping contra páginas públicas sem licença).

6. **Enriquecimento**  
   Camada separada (`enrichmentService`): normalização de nomes de empresa (dicionário, API de firmographics), após dados base estarem persistidos.

## Schema JSON de saída (alvo)

Ver `src/schemas/profileOutput.schema.json`. Campos: nome, headline, empresa atual, localização, experiências, educação, conexões, foto.

## Execução local

```bash
cp .env.example .env
docker compose up -d
npm install
npm run dev
```

Envio de lote (exemplo):

```http
POST http://localhost:3000/api/v1/jobs
Content-Type: application/json

{
  "urls": [
    "https://www.linkedin.com/in/exemplo"
  ]
}
```

Consulta de job:

```http
GET http://localhost:3000/api/v1/jobs/:jobId
```

## Escalabilidade (milhares de URLs)

- Aumentar instâncias de **workers** (mesmo código, mesmo Redis).
- Particionar por **filas** (prioridade / tenant) se necessário.
- Índices MongoDB em `jobId`, `status`, `createdAt`.
- **Horizontal**: API stateless; Redis e MongoDB gerenciados (Atlas, ElastiCache).

## Estrutura de pastas

```
src/
  config/          # env, logger
  models/          # Mongoose
  providers/       # coleta (mock + extensível)
  queues/          # Bull setup
  routes/          # REST
  services/        # enriquecimento, orquestração
  workers/         # processamento de jobs
  schemas/         # JSON schema documental
```
