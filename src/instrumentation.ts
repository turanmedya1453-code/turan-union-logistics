export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateServerEnv } = await import("@/lib/env");
    validateServerEnv();
    const { ensureTelegramPollingStarted } = await import("@/lib/telegram-bot-runner");
    ensureTelegramPollingStarted();
  }
}
