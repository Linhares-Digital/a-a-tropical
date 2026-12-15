# Açaí Tropical

Loja virtual Açaí Tropical, construída com React + TanStack Start e Cloudflare Workers + D1.

## Infraestrutura

- **Frontend e API:** Cloudflare Workers.
- **Banco de dados:** Cloudflare D1.
- **Pagamentos:** Mercado Pago Checkout Pro.
- **Deploy:** GitHub Actions → Cloudflare.
- **Migrações:** `migrations/`.

## Configuração inicial

O workflow `.github/workflows/deploy-cloudflare.yml` cria o banco D1 `acai-tropical-db` se ele ainda não existir, aplica as migrações e publica o Worker.

Configure estes *Repository secrets* (ou Organization secrets com acesso a este repositório) em GitHub → Settings → Secrets and variables → Actions:

| Secret | Uso |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Token Cloudflare com permissão para Workers e D1 |
| `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare |
| `MP_ACCESS_TOKEN` | Access Token privado da aplicação Mercado Pago |
| `MP_WEBHOOK_SECRET` | Segredo de assinatura do webhook Mercado Pago |
| `ADMIN_TOKEN` | Token longo e aleatório para proteger a área administrativa |

Os três últimos são enviados ao Worker como secrets pelo workflow. Não coloque esses valores no código-fonte.

Depois do primeiro deploy, configure no painel de integrações do Mercado Pago a URL de notificação:

`https://SEU-DOMINIO/api/webhooks/mercadopago`

Ative notificações de pagamento. O backend valida a assinatura HMAC e consulta o pagamento na API do Mercado Pago antes de marcar o pedido como pago.

## Rotas de API

- `GET /api/health` — status do Worker e do D1.
- `POST /api/orders` — cria pedido e preferência de pagamento.
- `POST /api/webhooks/mercadopago` — webhook autenticado.
- `GET /api/admin/orders` — pedidos (Bearer ADMIN_TOKEN).
- `PATCH /api/admin/orders/:id` — atualização de status.
- `GET/POST /api/admin/products` — consulta e cadastro de produtos (Bearer ADMIN_TOKEN).
- `PATCH/DELETE /api/admin/products/:id` — edição e desativação de produtos.

## Desenvolvimento local

```bash
bun install
bun run dev
```

Para testar o Worker com D1, configure o binding local do Wrangler e aplique as migrações com `bunx wrangler d1 migrations apply acai-tropical-db --local`.
