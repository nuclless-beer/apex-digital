import { current, database } from "../../lib/server";
/** Новые заявки с сайта для приложения команды. */
export async function GET() {
  const db = database();
  const me = await current(db);
  if (me?.role !== "owner") return Response.json({ error: "Нет доступа" }, { status: me ? 403 : 401 });
  const rows =
    await db`select id,created,data from records where kind='leads' and coalesce((data->>'stage')::int,0)=0 and data->>'done' is null order by id desc limit 50`;
  return Response.json(
    {
      leads: rows.map(({ id, created, data: d }) => ({
        id, created, name: d.name, text: [d.summary, d.body].filter(Boolean).join("\n"),
        // Старые заявки хранили только почту.
        via: d.via || "email", contact: d.contact || d.email || "",
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
