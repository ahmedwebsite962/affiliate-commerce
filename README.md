# affiliate-commerce

Arabic storefront and affiliate platform built with Next.js 16, Prisma and Supabase. Products and orders come from EasyOrders.

- Store: `a.com`
- Partners and admin: `partners.a.com`

## Development

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run db:migrate
npm run db:seed
npm run dev                  # http://localhost:3000 and http://partners.localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test           # unit tests
npm run build
npm run test:e2e   # Playwright against a production build on port 3100
```

Deployment steps are in [DEPLOY.md](DEPLOY.md).
