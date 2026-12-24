## Setup (from a clean clone)

1. Install dependencies:
   ```bash
   npm install

   cp .env.example .env

   npm run setup

   npm start
   ```

## Tests

Run the test suite with:

```bash
npm test
```

The test command generates the Prisma client, creates a temporary SQLite
database, applies all migrations, and runs Node's built-in test runner. It
removes the temporary database afterward and does not use `dev.db`.
