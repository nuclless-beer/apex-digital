import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { dirname, resolve, join, basename } from "node:path";
import { spawnSync } from "node:child_process";
process.chdir(import.meta.dirname);
const sources = [
  ".gitignore",
  ".vscode/launch.json",
  "Apex Digital.code-workspace",
  "README.md",
  "app",
  "components",
  "lib",
  "public",
  "env.mjs",
  "github.mjs",
  "local.mjs",
  "local-start.command",
  "publish.mjs",
  "publish.command",
  "setup.mjs",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.mjs",
  "open-next.config.ts",
  "wrangler.jsonc",
  "postcss.config.mjs",
  "tools/postgres/package.json",
  "tools/postgres/package-lock.json",
];
const files = [];
function collect(path, nested = false) {
  const name = basename(path);
  if (nested && (name.startsWith(".") || name === "node_modules")) return;
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) throw Error("Уберите ссылку из экспорта: " + path);
  if (stat.isDirectory()) {
    for (const child of readdirSync(path).sort())
      collect(join(path, child), true);
    return;
  }
  if (
    nested &&
    !/\.(tsx?|jsx?|mjs|css|svg|png|jpe?g|webp|avif|gif|ico|woff2?|txt)$/i.test(name)
  )
    throw Error(
      "Проверьте новый тип файла и добавьте его в github.mjs: " + path,
    );
  if (!stat.isFile() || stat.size > 25 * 1024 * 1024)
    throw Error("Проверьте размер файла: " + path);
  files.push(path);
}
for (const path of sources)
  if (path !== ".vscode/launch.json" || existsSync(path)) collect(path);
const folder = resolve(
  "github-export",
  "Apex-" + new Date().toISOString().replace(/[:.]/g, "-"),
);
if (existsSync(folder)) throw Error("Папка уже существует");
// GitHub принимает в браузере не больше 100 файлов за раз, поэтому большой проект делим на части.
const parts = Math.ceil(files.length / 100);
for (const [i, path] of files.entries()) {
  const target = join(folder, parts > 1 ? "chast-" + (Math.floor(i / 100) + 1) : "", path);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(path, target);
}
console.log("Для загрузки на GitHub подготовлено файлов — " + files.length);
if (parts > 1) console.log("Частей — " + parts + ". Загрузите содержимое каждой по очереди в корень репозитория.");
console.log(folder);
if (process.platform === "darwin" && !process.argv.includes("--no-open"))
  spawnSync("open", [folder]);
