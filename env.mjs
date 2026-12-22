import { existsSync } from "node:fs";
if (import.meta.main) {
  for (const mode of ["", "production", "development", "test"]) {
    const file = ".env" + (mode ? "." + mode : "");
    if (existsSync(file) || existsSync(file + ".local"))
      throw Error(
        "OpenNext включает .env в сборку. Уберите .env-файлы из проекта. Для локального запуска используйте .apex.local, для Worker — зашифрованную переменную APEX_DATABASE.",
      );
  }
} else {
  if (existsSync(".apex.local")) process.loadEnvFile(".apex.local");
}
