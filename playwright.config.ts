import { defineConfig, devices } from "@playwright/test";
import { config as chargerVariables } from "dotenv";

chargerVariables({ path: [".env.local", ".env"], quiet: true });

const baseURL = "http://localhost:4173";

// Acceptance tests: one spec per story (e2e/SCRUM-<n>.spec.ts), one test per acceptance criterion.
export default defineConfig({
	testDir: "./e2e",
	fullyParallel: false,
	workers: 1,
	reporter: [["list"]],
	use: {
		baseURL,
		locale: "fr-FR",
		timezoneId: "Africa/Tunis",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm build && pnpm preview --port 4173 --strictPort",
		url: baseURL,
		env: { BETTER_AUTH_URL: baseURL },
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
});
