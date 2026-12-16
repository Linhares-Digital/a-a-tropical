# Açaí Tropical

Loja virtual Açaí Tropical, construída com React + TanStack Start e Cloudflare Workers + D1.

> Deploy de verificação: workflow utiliza os secrets da organização para provisionar D1 e publicar o Worker.

## Infraestrutura

- **Frontend e API:** Cloudflare Workers.
- **Banco de dados:** Cloudflare D1.
- **Pagamentos:** Mercado Pago Checkout Pro.
- **Deploy:** GitHub Actions → Cloudflare.
- **Migrações:** `migrations/`.

## Configuração inicial

O workflow `.github/workflows/deploy-cloudflare.yml` cria o banco D1 `acai-tropical-db` se ele ainda não existir, aplica as migrações e publica o