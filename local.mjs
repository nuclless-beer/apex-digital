import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { resolve, join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { parseEnv } from "node:util";

process.chdir(import.meta.dirname);
const config = ".apex.local";
const dir = resolve(".apex-data");
const host = "127.0.0.1";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const next = "node_modules/next/dist/bin/next";
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error || result.status !== 0)
    throw Error(
      "Не удалось выполнить " + command + ". Посмотрите сообщение выше.",
    );
}
async function freePort(start) {
  for (let port = start; port < start + 50; port++) {
    const available = await new Promise((resolve) => {
      const s = createServer();
      s.once("error", () => resolve(false));
      s.listen(port, host, () => s.close(() => resolve(true)));
    });
    if (available) return port;
  }
  throw Error("Нет свободных локальных портов");
}
function openSite(url) {
  console.log("Apex Digital готов — " + url);
  console.log("Панель управления — " + url + "/admin");
  if (!process.argv.includes("--no-open") && process.platform === "darwin")
    spawnSync("open", [url]);
}
async function ready(url) {
  try {
    const page = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      redirect: "error",
    });
    return page.ok && (await page.text()).includes('class="sculpture');
  } catch {
    return false;
  }
}
let server;
let stopPostgres;
function stop() {
  if (server && server.exitCode === null && !server.killed)
    server.kill("SIGTERM");
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

async function main() {
  if (Number(process.versions.node.split(".")[0]) < 22)
    throw Error("Установите Node.js 24.");
  if (
    !existsSync(next) ||
    !existsSync("node_modules/postgres/package.json") ||
    !existsSync("node_modules/@ui-sdk/react/package.json")
  ) {
    console.log("Первый запуск. Устанавливаю зависимости Apex Digital…");
    run(npm, ["ci", "--no-audit", "--no-fund"]);
  }
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!existsSync(config)) {
    if (existsSync(join(dir, "data", "PG_VERSION")))
      throw Error(
        "Найдена существующая база. Восстановите файл .apex.local из резервной копии.",
      );
    const web = await freePort(3417),
      pg = await freePort(55439);
    const key = randomBytes(24).toString("hex");
    writeFileSync(
      config,
      `DATABASE_URL=postgresql://apex:${key}@${host}:${pg}/postgres\nSITE_URL=http://${host}:${web}\nAPEX_PG_DATA=.apex-data/data\n`,
      { mode: 0o600, flag: "wx" },
    );
  }
  const env = parseEnv(readFileSync(config, "utf8"));
  const site = new URL(env.SITE_URL);
  const url = site.origin;
  if (
    site.protocol !== "http:" ||
    ![host, "localhost"].includes(site.hostname) ||
    !site.port
  )
    throw Error("Укажите локальный SITE_URL с портом в .apex.local.");
  const bind = site.hostname;
  let newDatabase = false;
  if (env.APEX_PG_DATA) {
    const db = new URL(env.DATABASE_URL);
    if (
      db.hostname !== host ||
      !/^\d+$/.test(db.port) ||
      db.username !== "apex"
    )
      throw Error("Проверьте локальную конфигурацию PostgreSQL.");
    const data = resolve(env.APEX_PG_DATA);
    const bin = resolve(
      "tools/postgres/node_modules/@embedded-postgres",
      process.platform + "-" + process.arch,
      "native/bin",
    );
    const ctl = join(bin, "pg_ctl");
    if (!existsSync(ctl)) {
      if (process.platform !== "darwin")
        throw Error(
          "Автоматическая установка PostgreSQL предназначена для Mac. Укажите свою базу в .apex.local без APEX_PG_DATA.",
        );
      console.log("Устанавливаю локальную PostgreSQL…");
      run(npm, ["ci", "--prefix", "tools/postgres", "--no-audit", "--no-fund"]);
    }
    if (!existsSync(join(data, "PG_VERSION"))) {
      if (data !== join(dir, "data"))
        throw Error(
          "Не найдена прежняя база PostgreSQL. Проверьте APEX_PG_DATA в .apex.local.",
        );
      newDatabase = true;
      console.log("Создаю локальную базу…");
      run(
        join(bin, "initdb"),
        [
          "-D",
          data,
          "-U",
          "apex",
          "-A",
          "scram-sha-256",
          "--pwfile=/dev/stdin",
          "-E",
          "UTF8",
          "--locale=C",
        ],
        { stdio: ["pipe", "inherit", "inherit"], input: db.password + "\n" },
      );
    }
    if (
      spawnSync(ctl, ["-D", data, "status"], { stdio: "ignore" }).status !== 0
    ) {
      console.log("Запускаю PostgreSQL…");
      run(ctl, [
        "-D",
        data,
        "-l",
        join(dir, "postgres.log"),
        "-o",
        "-p " + db.port + " -h " + host,
        "-w",
        "start",
      ]);
      stopPostgres = () =>
        spawnSync(ctl, ["-D", data, "-m", "fast", "-w", "stop"], {
          stdio: "ignore",
        });
    }
  }
  if (await ready(url)) {
    console.log("Сайт уже запущен.");
    stopPostgres = undefined;
    openSite(url);
    return;
  }
  if (
    bind === host &&
    (await freePort(Number(site.port))) !== Number(site.port)
  )
    throw Error(
      "Порт " + site.port + " занят. Измените SITE_URL в .apex.local.",
    );
  const childEnv = {
    ...process.env,
    DATABASE_URL: env.DATABASE_URL,
    SITE_URL: url,
    // Уведомления о заявках: добавьте две строки в .apex.local.
    TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN || "",
    TELEGRAM_CHAT_ID: env.TELEGRAM_CHAT_ID || "",
  };
  delete childEnv.APEX_RUNTIME;
  if (env.APEX_PG_DATA) {
    const initialized = join(dir, "initialized");
    if (
      newDatabase ||
      !existsSync(initialized) ||
      readFileSync(initialized, "utf8").trim() !== "v3"
    ) {
      console.log(
        "Проверяю таблицы. Если появятся три пароля владельцев, сохраните их.",
      );
      run(process.execPath, ["setup.mjs"], { env: childEnv });
      writeFileSync(initialized, "v3\n");
    }
  }
  console.log("Запускаю сайт. Для остановки нажмите Shift + F5 или Ctrl + C.");
  server = spawn(process.execPath, [next, "dev", "-p", site.port, "-H", bind], {
    stdio: "inherit",
    env: childEnv,
  });
  const done = new Promise((resolve, reject) => {
    server.once("exit", resolve);
    server.once("error", reject);
  });
  while (server.exitCode === null && !server.signalCode && !server.killed) {
    await pause(350);
    if (await ready(url)) {
      openSite(url);
      break;
    }
  }
  const code = await done;
  if (code && !server.killed) process.exitCode = code;
}
try {
  await main();
} catch (error) {
  stop();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  stopPostgres?.();
}
