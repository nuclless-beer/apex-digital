import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
let input = "";
for await (const part of process.stdin) input += part;
let url;
try {
  url = new URL(input.trim());
  if (
    !["postgresql:", "postgres:"].includes(url.protocol) ||
    !url.password ||
    !url.hostname ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.pathname.length < 2
  )
    throw Error();
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.delete("channel_binding"); // Neon добавляет его в адрес, Cloudflare Workers такое не умеет
} catch {
  console.error(
    "Нужен адрес удалённой PostgreSQL с именем базы, пользователем и паролем.",
  );
  process.exit(1);
}
const dir = mkdtempSync(join(tmpdir(), "apex-deploy-"));
try {
  const file = join(dir, "binding.json");
  writeFileSync(file, JSON.stringify({ APEX_DATABASE: url.href }), {
    mode: 0o600,
  });
  const init = spawnSync(process.execPath, ["setup.mjs"], {
    env: { ...process.env, DATABASE_URL: url.href },
    stdio: ["ignore", "inherit", "pipe"],
  });
  if (init.status !== 0)
    throw Error(
      "Настройка PostgreSQL не удалась. Проверьте адрес, доступ по TLS и право создавать таблицы.",
    );
  const upload = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "deploy", "--secrets-file", file],
    { stdio: ["inherit", "inherit", "inherit"] },
  );
  if (upload.status !== 0)
    throw Error(
      "Публикация не завершена. Сохраните уже выданные пароли и проверьте вывод Wrangler.",
    );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
