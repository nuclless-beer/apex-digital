import { database } from "../../../lib/server";
import { z } from "zod";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const db = database();
  const { id } = await params;
  const row =
    z.uuid().safeParse(id).success &&
    (await db`select mime,body from files where id=${id}`)[0];
  return row
    ? new Response(new Uint8Array(row.body), {
        headers: {
          "Content-Type": row.mime,
          "Content-Disposition":
            row.mime === "application/pdf"
              ? 'attachment; filename="document.pdf"'
              : "inline",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public,max-age=3600",
        },
      })
    : new Response(null, { status: 404 });
}
