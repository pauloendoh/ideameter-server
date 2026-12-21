import { configDefaults, defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    // load .env like src/server.ts does (tests import modules directly)
    setupFiles: ["dotenv/config"],
    exclude: [...configDefaults.exclude, "build/**/*"],
    coverage: {
      provider: "v8",
      include: ["**/*Service.ts"],
    },

    env: {
      DATABASE_URL: "postgresql://prisma:prisma@localhost:5433/tests",
    },
  },
})
