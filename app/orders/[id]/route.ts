import { current, database } from "../../../lib/server";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const db = database();
  const me = await current(db);
  const id = Number((await params).id);
  if (!me || !Number.isSafeInteger(id))
    return new Response(null, { status: 404 });
  const [row] =
    await db`select m.attachment,m.filename from messages m join orders o on m.oid=o.id where m.id=${id} and (o.client=${me.id} or ${me.role === "owner"}) and m.attachment is not null`;
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.attachment), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(row.filename).replace(/'/g, "%27"),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
