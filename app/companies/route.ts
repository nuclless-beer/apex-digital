import { current, database } from "../../lib/server";
/** Компании, которым пишет команда. Видят только владельцы. */
export async function GET() {
  const db = database();
  const me = await current(db);
  if (me?.role !== "owner") return Response.json({ error: "Нет доступа" }, { status: me ? 403 : 401 });
  const companies = await db`select c.id,c.name,c.niche,c.city,c.telegram,c.instagram,c.phone,c.email,c.site,c.note,c.stage,c.owner,u.login,c.oid,c.created,
      to_char(c.next_at,'YYYY-MM-DD') as next, coalesce(t.n,0)::int as touches, coalesce(t.log,'[]') as log
    from companies c left join users u on u.id=c.owner
    left join lateral (select count(*) as n,(jsonb_agg(jsonb_build_object('at',x.created,'login',w.login,'channel',x.channel) order by x.id desc) filter (where x.r<=5)) as log
      from (select *,row_number() over(order by id desc) as r from touches where cid=c.id) x left join users w on w.id=x.uid) t on true
    order by c.id desc`;
  const templates = await db`select id,data->>'title' as title,data->>'body' as body from records where kind='templates' order by id`;
  const team = await db`select id,login from users where role='owner' order by id`;
  return Response.json({ companies, templates, team, me: me.id }, { headers: { "Cache-Control": "private, no-store" } });
}
