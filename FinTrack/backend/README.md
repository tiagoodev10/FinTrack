# Backend

## Database setup

Set the MySQL connection values and a private `JWT_SECRET` of at least 32
characters in `.env`. Use `DB_NAME=FINTRACK` for the database in the supplied
SQL script.

```sh
npm install
npm run db:migrate
npm start
```

The initial migration adopts the seven tables from the supplied SQL when their
schema matches. It creates the tables only if none exist and stops on a partial
or incompatible schema; it does not recreate or drop existing tables. Sequelize
records the adoption in `SequelizeMeta`, so future `npm run db:migrate` calls
apply only new migrations. This baseline is intentionally non-reversible.

For a brand-new database only, run `npm run db:create` before `npm run db:migrate`.
