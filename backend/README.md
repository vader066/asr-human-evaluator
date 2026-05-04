Migrations are performed using goose

```bash
goose -dir backend/migrations postgres "$DATABASE_URL" up
```
