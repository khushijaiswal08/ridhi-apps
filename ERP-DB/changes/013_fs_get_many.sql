-- 013 · core.fs_get_many — read many Firestore-style documents in ONE request (5 Dec 2026)
--
-- WHY: signing in to R-one asks for ~79 documents one by one (fs_get, ~0.28 s each, plus the trip from India), part of a
--      17 s wait before "My work today" shows. One call for the lot removes most of those round trips.
-- SAFE BY DESIGN:
--   * it only CALLS core.fs_get for each document, as the SAME caller (security invoker), so every access rule
--     (fs_can, "not an ERP sign-in") applies exactly as before; it adds no new way to read anything;
--   * one refused or missing document does not fail the others: each answer is { ok, v } or { ok:false, e };
--   * at most 100 documents per call; more is refused (the page sends 50 at a time);
--   * read only (stable): writes nothing.
-- INPUT:  p_refs = [{ "c": "<collection>", "i": "<id>" }, ...]
-- OUTPUT: [{ "ok": true, "v": <document or null> } | { "ok": false, "e": "<message>" }, ...]   (same order as p_refs)
-- UNDO:   drop function core.fs_get_many(jsonb);   (the page falls back to fs_get one by one by itself)
-- STATUS: already run on the ERP project (5 Dec 2026).

begin;

create or replace function core.fs_get_many(p_refs jsonb) returns jsonb
language plpgsql stable security invoker set search_path = core, public as $$
declare r jsonb; out jsonb := '[]'::jsonb;
begin
  if p_refs is null or jsonb_typeof(p_refs) <> 'array' then raise exception 'fs_get_many: a list is needed'; end if;
  if jsonb_array_length(p_refs) > 100 then raise exception 'fs_get_many: at most 100 documents per call'; end if;
  for r in select value from jsonb_array_elements(p_refs) loop
    begin
      out := out || jsonb_build_array(jsonb_build_object('ok', true, 'v', core.fs_get(r->>'c', r->>'i')));
    exception when others then
      out := out || jsonb_build_array(jsonb_build_object('ok', false, 'e', sqlerrm));
    end;
  end loop;
  return out;
end $$;

revoke all on function core.fs_get_many(jsonb) from public;
grant execute on function core.fs_get_many(jsonb) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

-- check: runs as the SQL editor's role, so only the shape is checked (rights are checked by fs_get itself)
select case when core.fs_get_many('[{"c":"__none__","i":"__none__"}]'::jsonb) is not null
             and jsonb_array_length(core.fs_get_many('[]'::jsonb)) = 0 then 'PASS' else 'FAIL' end as fs_get_many_shape;

commit;
