-- LIFE RESET · ligas entre amigos, puntos del día, fotos e historias de la comunidad
-- Ejecútalo DESPUÉS de schema.sql: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar varias veces sin problema. Las preguntas están en supabase/questions.sql.
--
-- Seguridad: las tablas no se pueden leer ni escribir directamente (salvo las historias publicadas,
-- que se pueden leer). Todo pasa por funciones que comprueban quién eres. Las respuestas del reto
-- nunca llegan al móvil antes de contestar y el tiempo lo mide el servidor.

-- Día "de la app": hora de España (el día cambia a medianoche en Madrid, no en UTC).
create or replace function public.lr_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Madrid')::date
$$;

-- ---------------------------------------------------------------------------
-- Perfil público: solo el apodo
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 20),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;

create or replace function public.lr_clean(t text, maxlen int) returns text
language sql immutable set search_path = '' as $$
  select left(regexp_replace(btrim(coalesce(t, '')), '\s+', ' ', 'g'), maxlen)
$$;

create or replace function public.lr_uid() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  return auth.uid();
end $$;

create or replace function public.get_my_profile() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('nickname', p.nickname, 'avatar', p.avatar_path) from public.profiles p where p.user_id = auth.uid()
$$;

create or replace function public.set_nickname(p_nickname text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  n text := public.lr_clean(p_nickname, 20);
begin
  if char_length(n) < 2 then
    raise exception 'nickname_too_short';
  end if;
  -- Dentro de una liga no puede haber dos nombres iguales (si no, no se sabe quién es quién).
  if exists (
    select 1 from public.league_members a
    join public.league_members b on b.league_id = a.league_id and b.user_id <> me
    join public.profiles p on p.user_id = b.user_id
    where a.user_id = me and lower(p.nickname) = lower(n)
  ) then
    raise exception 'nickname_taken_in_league';
  end if;
  insert into public.profiles (user_id, nickname) values (me, n)
  on conflict (user_id) do update set nickname = excluded.nickname;
  return json_build_object('nickname', n);
end $$;

-- ---------------------------------------------------------------------------
-- Ligas: grupos de amigos independientes. Cada uno compite contra los demás de su liga.
-- La temporada es el año natural: termina el 31 de diciembre.
-- ---------------------------------------------------------------------------
create table if not exists public.leagues (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 30),
  emoji      text not null default '🏆' check (char_length(emoji) <= 8),
  code       text not null unique,
  owner      uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.league_members (
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index if not exists league_members_user on public.league_members (user_id);

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
revoke all on public.leagues, public.league_members from anon, authenticated;

create or replace function public.lr_is_member(p_league uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.league_members where league_id = p_league and user_id = p_user)
$$;

create or replace function public.lr_require_profile(me uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = me) then
    raise exception 'needs_nickname';
  end if;
end $$;

create or replace function public.create_league(p_name text, p_emoji text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  n text := public.lr_clean(p_name, 30);
  e text := coalesce(nullif(public.lr_clean(p_emoji, 8), ''), '🏆');
  c text;
  l uuid;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  perform public.lr_require_profile(me);
  if char_length(n) < 2 then
    raise exception 'name_too_short';
  end if;
  if (select count(*) from public.leagues where owner = me) >= 5 then
    raise exception 'too_many_owned';
  end if;
  if (select count(*) from public.league_members where user_id = me) >= 10 then
    raise exception 'too_many_leagues';
  end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.leagues where code = c);
  end loop;
  insert into public.leagues (name, emoji, code, owner) values (n, e, c, me) returning id into l;
  insert into public.league_members (league_id, user_id) values (l, me);
  return json_build_object('id', l, 'code', c);
end $$;

create or replace function public.join_league(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  lg public.leagues;
begin
  perform public.lr_require_profile(me);
  select * into lg from public.leagues where code = upper(btrim(p_code));
  if lg.id is null then
    raise exception 'league_not_found';
  end if;
  if public.lr_is_member(lg.id, me) then
    return json_build_object('id', lg.id, 'name', lg.name, 'already', true);
  end if;
  if (select count(*) from public.league_members where league_id = lg.id) >= 50 then
    raise exception 'league_full';
  end if;
  if exists (
    select 1 from public.league_members m
    join public.profiles p on p.user_id = m.user_id
    join public.profiles mine on mine.user_id = me
    where m.league_id = lg.id and lower(p.nickname) = lower(mine.nickname)
  ) then
    raise exception 'nickname_taken_here';
  end if;
  if (select count(*) from public.league_members where user_id = me) >= 10 then
    raise exception 'too_many_leagues';
  end if;
  insert into public.league_members (league_id, user_id) values (lg.id, me);
  return json_build_object('id', lg.id, 'name', lg.name, 'already', false);
end $$;

-- Sin entrar: solo para enseñar el nombre de la liga en la invitación.
create or replace function public.peek_league(p_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('name', l.name, 'emoji', l.emoji, 'members', (select count(*) from public.league_members m where m.league_id = l.id))
  from public.leagues l where l.code = upper(btrim(p_code)) and auth.uid() is not null
$$;

create or replace function public.leave_league(p_league uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  heir uuid;
begin
  delete from public.league_members where league_id = p_league and user_id = me;
  if (select owner from public.leagues where id = p_league) = me then
    select user_id into heir from public.league_members where league_id = p_league order by joined_at limit 1;
    if heir is null then
      delete from public.leagues where id = p_league;
    else
      update public.leagues set owner = heir where id = p_league;
    end if;
  elsif not exists (select 1 from public.league_members where league_id = p_league) then
    delete from public.leagues where id = p_league;
  end if;
end $$;

create or replace function public.kick_member(p_league uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
begin
  if (select owner from public.leagues where id = p_league) is distinct from me then
    raise exception 'not_owner';
  end if;
  if p_user = me then
    raise exception 'cannot_kick_self';
  end if;
  delete from public.league_members where league_id = p_league and user_id = p_user;
end $$;

create or replace function public.my_leagues() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.joined_at), '[]'::json) from (
    select l.id, l.name, l.emoji, l.code, (l.owner = auth.uid()) as is_owner, m.joined_at,
           (select count(*) from public.league_members mm where mm.league_id = l.id) as members
    from public.league_members m join public.leagues l on l.id = m.league_id
    where m.user_id = auth.uid()
  ) x
$$;

-- ---------------------------------------------------------------------------
-- Reto diario: 3 preguntas iguales para todos, con tiempo. Una partida al día.
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_questions (
  id          int primary key,
  kind        text not null check (kind in ('choice', 'number')),
  question    text not null,
  options     text[],
  answer      text not null,   -- choice: posición de la buena (0, 1, 2…) · number: el número
  unit        text,
  explanation text not null,
  source      text,
  day         date,            -- opcional: fija esta pregunta para un día concreto (hasta 3 por día)
  check (kind = 'number' or (options is not null and array_length(options, 1) between 2 and 4))
);

alter table public.quiz_questions drop constraint if exists quiz_questions_day_key;
create index if not exists quiz_questions_day on public.quiz_questions (day) where day is not null;

create table if not exists public.quiz_plays (
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  q           int  not null check (q between 0 and 2),
  question_id int  not null,
  started_at  timestamptz not null default now(),
  answered_at timestamptz,
  answer      text,
  correct     boolean,
  points      int not null default 0,
  primary key (user_id, day, q)
);

create table if not exists public.quiz_days (
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  base        int not null,
  multiplier  numeric(3, 1) not null,
  total       int not null,
  streak      int not null,
  correct     int not null,
  primary key (user_id, day)
);
create index if not exists quiz_days_day on public.quiz_days (day);

-- Puntos del día (lo que cuenta en la liga desde diciembre de 2026): hábitos, misión del día,
-- redes bajo control y diario. Lo manda la app de cada uno; solo se puede tocar el día de hoy.
create table if not exists public.day_scores (
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  habits_done int not null default 0,
  habits_due  int not null default 0,
  social_min  int,
  diary       boolean not null default false,
  mission     boolean not null default false,
  base        int not null default 0,
  streak      int not null default 0,
  multiplier  numeric(3, 1) not null default 1,
  total       int not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists day_scores_day on public.day_scores (day);
alter table public.day_scores enable row level security;
revoke all on public.day_scores from anon, authenticated;

alter table public.quiz_questions enable row level security;
alter table public.quiz_plays enable row level security;
alter table public.quiz_days enable row level security;
revoke all on public.quiz_questions, public.quiz_plays, public.quiz_days from anon, authenticated;

-- Segundos para contestar (más para escribir un número).
create or replace function public.lr_quiz_secs(k text) returns int
language sql immutable set search_path = '' as $$
  select case when k = 'number' then 30 else 20 end
$$;

-- Las 3 preguntas de un día: primero las fijadas para ese día; el resto, por turno
-- (2 de opciones y la última de adivinar un número), sin repetir hasta agotar la lista.
create or replace function public.lr_day_questions(d date) returns int[]
language plpgsql stable security definer set search_path = '' as $$
declare
  ids int[];
  pool_c int[];
  pool_n int[];
  idx int := d - date '2026-01-01';
  pick int;
  k int := 0;
begin
  select coalesce(array_agg(id order by id), '{}') into ids from public.quiz_questions where day = d;
  ids := ids[1:3];
  select coalesce(array_agg(id order by md5(id::text || 'life-reset')), '{}') into pool_c from public.quiz_questions where day is null and kind = 'choice';
  select coalesce(array_agg(id order by md5(id::text || 'life-reset')), '{}') into pool_n from public.quiz_questions where day is null and kind = 'number';
  while coalesce(array_length(ids, 1), 0) < 3 and k < 10 loop
    if coalesce(array_length(ids, 1), 0) = 2 and array_length(pool_n, 1) > 0 then
      pick := pool_n[1 + ((idx + k) % array_length(pool_n, 1) + array_length(pool_n, 1)) % array_length(pool_n, 1)];
    elsif array_length(pool_c, 1) > 0 then
      pick := pool_c[1 + ((idx * 2 + k) % array_length(pool_c, 1) + array_length(pool_c, 1)) % array_length(pool_c, 1)];
    else
      pick := pool_n[1 + ((idx + k) % array_length(pool_n, 1) + array_length(pool_n, 1)) % array_length(pool_n, 1)];
    end if;
    if pick is not null and not (pick = any (ids)) then
      ids := ids || pick;
    end if;
    k := k + 1;
  end loop;
  return ids;
end $$;

-- Racha del reto: días seguidos jugados (hasta ayer) + hoy.
create or replace function public.lr_quiz_streak(me uuid, d date) returns int
language plpgsql stable security definer set search_path = '' as $$
declare
  n int := 0;
begin
  while exists (select 1 from public.quiz_days where user_id = me and day = d - 1 - n) loop
    n := n + 1;
  end loop;
  return n + 1;
end $$;

create or replace function public.lr_multiplier(streak int) returns numeric
language sql immutable set search_path = '' as $$
  select case when streak >= 30 then 2.0 when streak >= 7 then 1.5 when streak >= 3 then 1.2 else 1.0 end
$$;

-- Si alguien deja una pregunta a medias y se le acaba el tiempo, cuenta como fallada.
create or replace function public.lr_quiz_expire(me uuid, d date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.quiz_plays p set answered_at = now(), correct = false, points = 0
  from public.quiz_questions qq
  where p.user_id = me and p.day = d and p.answered_at is null and qq.id = p.question_id
    and now() > p.started_at + make_interval(secs => public.lr_quiz_secs(qq.kind) + 3);
end $$;

-- Cierra el día cuando las 3 están contestadas: puntos × multiplicador de racha.
create or replace function public.lr_quiz_finish(me uuid, d date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s int;
  b int;
  c int;
begin
  if exists (select 1 from public.quiz_days where user_id = me and day = d) then
    return;
  end if;
  if (select count(*) from public.quiz_plays where user_id = me and day = d and answered_at is not null) < 3 then
    return;
  end if;
  select coalesce(sum(points), 0), count(*) filter (where correct) into b, c from public.quiz_plays where user_id = me and day = d;
  s := public.lr_quiz_streak(me, d);
  insert into public.quiz_days (user_id, day, base, multiplier, total, streak, correct)
  values (me, d, b, public.lr_multiplier(s), round(b * public.lr_multiplier(s)), s, c);
end $$;

create or replace function public.lr_reveal(p public.quiz_plays) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'q', p.q, 'kind', qq.kind, 'question', qq.question, 'options', qq.options, 'unit', qq.unit,
    'your_answer', p.answer, 'correct', p.correct, 'points', p.points,
    'answer', qq.answer, 'explanation', qq.explanation, 'source', qq.source)
  from public.quiz_questions qq where qq.id = p.question_id
$$;

-- Estado de hoy: lo ya contestado (con su solución) y el resultado si has terminado.
create or replace function public.quiz_today() returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
  res json;
begin
  perform public.lr_quiz_expire(me, d);
  perform public.lr_quiz_finish(me, d);
  select json_build_object(
    'day', d,
    'questions', coalesce(array_length(public.lr_day_questions(d), 1), 0),
    'answered', coalesce((select json_agg(public.lr_reveal(p) order by p.q) from public.quiz_plays p where p.user_id = me and p.day = d and p.answered_at is not null), '[]'::json),
    'pending', (select p.q from public.quiz_plays p where p.user_id = me and p.day = d and p.answered_at is null),
    'result', (select json_build_object('base', x.base, 'multiplier', x.multiplier, 'total', x.total, 'streak', x.streak, 'correct', x.correct) from public.quiz_days x where x.user_id = me and x.day = d),
    'streak_if_play', public.lr_quiz_streak(me, d)
  ) into res;
  return res;
end $$;

-- Empieza (o retoma) la pregunta q. Hay que ir en orden. El reloj lo pone el servidor.
create or replace function public.quiz_start(p_q int) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
  ids int[] := public.lr_day_questions(d);
  p public.quiz_plays;
  qq public.quiz_questions;
begin
  if p_q < 0 or p_q > 2 or p_q >= coalesce(array_length(ids, 1), 0) then
    raise exception 'bad_question';
  end if;
  perform public.lr_quiz_expire(me, d);
  if p_q > 0 and not exists (select 1 from public.quiz_plays where user_id = me and day = d and q = p_q - 1 and answered_at is not null) then
    raise exception 'answer_previous_first';
  end if;
  select * into p from public.quiz_plays where user_id = me and day = d and q = p_q;
  if p.user_id is not null and p.answered_at is not null then
    raise exception 'already_answered';
  end if;
  if p.user_id is null then
    insert into public.quiz_plays (user_id, day, q, question_id) values (me, d, p_q, ids[p_q + 1]) returning * into p;
  end if;
  select * into qq from public.quiz_questions where id = p.question_id;
  return json_build_object(
    'q', p_q, 'kind', qq.kind, 'question', qq.question, 'options', qq.options, 'unit', qq.unit,
    'seconds', public.lr_quiz_secs(qq.kind),
    'seconds_left', greatest(0, public.lr_quiz_secs(qq.kind) - extract(epoch from now() - p.started_at)));
end $$;

-- Contesta la pregunta q. Puntos:
--   opciones: acierto = 500 + hasta 500 por rapidez
--   número: hasta 1000 según lo cerca que te quedes (a un 50 % o más de error, 0)
create or replace function public.quiz_answer(p_q int, p_answer text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
  p public.quiz_plays;
  qq public.quiz_questions;
  secs int;
  elapsed numeric;
  ok boolean := false;
  pts int := 0;
  g numeric;
  a numeric;
  err numeric;
  ans text := left(btrim(coalesce(p_answer, '')), 40);
begin
  select * into p from public.quiz_plays where user_id = me and day = d and q = p_q for update;
  if p.user_id is null then
    raise exception 'not_started';
  end if;
  if p.answered_at is not null then
    raise exception 'already_answered';
  end if;
  select * into qq from public.quiz_questions where id = p.question_id;
  secs := public.lr_quiz_secs(qq.kind);
  elapsed := extract(epoch from now() - p.started_at);
  if elapsed <= secs + 2 and ans <> '' then
    if qq.kind = 'choice' then
      ok := ans = qq.answer;
      if ok then
        pts := 500 + round(500 * greatest(0, secs - elapsed) / secs);
      end if;
    else
      a := qq.answer::numeric;
      begin
        g := ans::numeric; -- la app manda el número limpio: 1500 o 1500.5
      exception when others then
        g := null;
      end;
      -- «1.500» puede ser mil quinientos o uno coma cinco: vale la lectura que más se acerque.
      if ans ~ '^\d{1,3}\.\d{3}$' and abs(replace(ans, '.', '')::numeric - a) < abs(g - a) then
        g := replace(ans, '.', '')::numeric;
      end if;
      if g is not null then
        ans := g::text;
        err := abs(g - a) / greatest(abs(a), 1);
        pts := round(1000 * greatest(0, 1 - err * 2));
        ok := err <= 0.1;
      end if;
    end if;
  end if;
  update public.quiz_plays set answered_at = now(), answer = nullif(ans, ''), correct = ok, points = pts
  where user_id = me and day = d and q = p_q
  returning * into p;
  perform public.lr_quiz_finish(me, d);
  return json_build_object(
    'reveal', public.lr_reveal(p),
    'result', (select json_build_object('base', x.base, 'multiplier', x.multiplier, 'total', x.total, 'streak', x.streak, 'correct', x.correct) from public.quiz_days x where x.user_id = me and x.day = d));
end $$;

-- Puntos de un jugador en un año: días terminados (con multiplicador) + días a medias (sin él).
create or replace function public.lr_points(p_user uuid, y int) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(total) from public.quiz_days where user_id = p_user and extract(year from day) = y), 0)::int
       + coalesce((select sum(p.points) from public.quiz_plays p
                   where p.user_id = p_user and extract(year from p.day) = y
                     and not exists (select 1 from public.quiz_days x where x.user_id = p.user_id and x.day = p.day)), 0)::int
       + coalesce((select sum(total) from public.day_scores where user_id = p_user and extract(year from day) = y), 0)::int
$$;

-- Puntos del día (máximo 100 antes de la racha):
--   hábitos hasta 40 (con menos de 3 hábitos no se llega al máximo) · misión 30
--   redes: 30 min o menos 20, una hora 15, dos horas 5 · diario 10
create or replace function public.lr_day_base(done int, due int, social int, diary boolean, mission boolean) returns int
language sql immutable set search_path = '' as $$
  select (case when due > 0 then round(40.0 * least(done, due) / greatest(due, 3)) else 0 end)::int
       + case when mission then 30 else 0 end
       + case when social is null then 0 when social <= 30 then 20 when social <= 60 then 15 when social <= 120 then 5 else 0 end
       + case when diary then 10 else 0 end
$$;

-- Días seguidos hasta ayer con 50 puntos o más.
create or replace function public.lr_day_streak(me uuid, d date) returns int
language plpgsql stable security definer set search_path = '' as $$
declare
  n int := 0;
begin
  while exists (select 1 from public.day_scores where user_id = me and day = d - 1 - n and base >= 50) loop
    n := n + 1;
  end loop;
  return n;
end $$;

-- La app manda cómo va tu día; el servidor calcula los puntos. Con 50 o más, el día cuenta para la racha
-- y la racha multiplica: 3 días ×1,2 · 7 días ×1,5 · 30 días ×2.
create or replace function public.report_day(p_habits_done int, p_habits_due int, p_social int, p_diary boolean, p_mission boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
  due int := least(greatest(coalesce(p_habits_due, 0), 0), 30);
  done int := least(greatest(coalesce(p_habits_done, 0), 0), least(greatest(coalesce(p_habits_due, 0), 0), 30));
  soc int := case when p_social is null then null else least(greatest(p_social, 0), 1440) end;
  b int;
  s int;
  m numeric;
  r public.day_scores;
begin
  b := public.lr_day_base(done, due, soc, coalesce(p_diary, false), coalesce(p_mission, false));
  s := case when b >= 50 then public.lr_day_streak(me, d) + 1 else 0 end;
  m := case when s > 0 then public.lr_multiplier(s) else 1 end;
  insert into public.day_scores (user_id, day, habits_done, habits_due, social_min, diary, mission, base, streak, multiplier, total, updated_at)
  values (me, d, done, due, soc, coalesce(p_diary, false), coalesce(p_mission, false), b, s, m, round(b * m), now())
  on conflict (user_id, day) do update set
    habits_done = excluded.habits_done, habits_due = excluded.habits_due, social_min = excluded.social_min,
    diary = excluded.diary, mission = excluded.mission, base = excluded.base, streak = excluded.streak,
    multiplier = excluded.multiplier, total = excluded.total, updated_at = now()
  returning * into r;
  return json_build_object('day', d, 'base', r.base, 'streak', r.streak, 'multiplier', r.multiplier, 'total', r.total,
                           'streak_before', public.lr_day_streak(me, d));
end $$;

-- Clasificación de una liga (solo para sus miembros). p_year null = temporada actual.
create or replace function public.league_standings(p_league uuid, p_year int default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.lr_uid();
  d date := public.lr_today();
  y int := coalesce(p_year, extract(year from public.lr_today())::int);
  res json;
begin
  if not public.lr_is_member(p_league, v_me) then
    raise exception 'not_member';
  end if;
  select json_build_object(
    'league', (select json_build_object('id', l.id, 'name', l.name, 'emoji', l.emoji, 'code', l.code, 'is_owner', l.owner = v_me) from public.leagues l where l.id = p_league),
    'year', y,
    'today', d,
    'season_ends', make_date(y, 12, 31),
    'players', coalesce(json_agg(r order by r.points desc, r.nickname), '[]'::json)
  ) into res
  from (
    select m.user_id = v_me as me, m.user_id as id, coalesce(pr.nickname, 'Jugador') as nickname, pr.avatar_path as avatar,
           public.lr_points(m.user_id, y) as points,
           (select count(*) from public.day_scores x where x.user_id = m.user_id and extract(year from x.day) = y and x.base > 0) as days,
           ds.total as today_points,
           coalesce(ds.base, 0) > 0 as played_today,
           coalesce(ds.mission, false) as mission_today,
           public.lr_posted(m.user_id, d) as posted_today,
           case when coalesce(ds.base, 0) >= 50 then ds.streak else public.lr_day_streak(m.user_id, d) end as streak
    from public.league_members m
    left join public.profiles pr on pr.user_id = m.user_id
    left join public.day_scores ds on ds.user_id = m.user_id and ds.day = d
    where m.league_id = p_league
  ) r;
  return res;
end $$;

-- Resumen del año para el «Wrapped»: tu reto diario y cómo quedaste en cada liga.
create or replace function public.my_year_summary(p_year int) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
begin
  return json_build_object(
    'year', p_year,
    'points', public.lr_points(me, p_year),
    'days', (select count(*) from (
               select day from public.quiz_days where user_id = me and extract(year from day) = p_year
               union select day from public.day_scores where user_id = me and extract(year from day) = p_year and base > 0) z),
    'best_day', (select json_build_object('day', z.day, 'total', z.total) from (
               select day, total from public.quiz_days where user_id = me and extract(year from day) = p_year
               union all select day, total from public.day_scores where user_id = me and extract(year from day) = p_year) z
               order by z.total desc, z.day limit 1),
    'best_streak', greatest(
               (select coalesce(max(streak), 0) from public.quiz_days where user_id = me and extract(year from day) = p_year),
               (select coalesce(max(streak), 0) from public.day_scores where user_id = me and extract(year from day) = p_year)),
    'missions', (select count(*) from public.day_scores where user_id = me and extract(year from day) = p_year and mission),
    'answered', (select count(*) from public.quiz_plays where user_id = me and extract(year from day) = p_year and answered_at is not null),
    'correct', (select count(*) from public.quiz_plays where user_id = me and extract(year from day) = p_year and correct),
    'leagues', coalesce((
      select json_agg(json_build_object('name', l.name, 'emoji', l.emoji, 'members', t.members, 'rank', t.rank))
      from public.leagues l
      join lateral (
        select count(*) as members,
               1 + count(*) filter (where public.lr_points(m.user_id, p_year) > public.lr_points(me, p_year)) as rank
        from public.league_members m where m.league_id = l.id
      ) t on true
      where public.lr_is_member(l.id, me)
    ), '[]'::json)
  );
end $$;

-- ---------------------------------------------------------------------------
-- Historias de la comunidad: cualquiera con cuenta puede contar la suya y todos las ven en Dopamina.
-- Se ocultan solas al recibir 3 denuncias. Para borrar una a mano: Table Editor → community_stories.
-- ---------------------------------------------------------------------------
create table if not exists public.community_stories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  author     text not null,
  title      text not null check (char_length(title) between 5 and 90),
  body       text not null check (char_length(body) between 80 and 1500),
  lesson     text check (char_length(lesson) <= 140),
  created_at timestamptz not null default now(),
  hidden     boolean not null default false,
  likes      int not null default 0,
  reports    int not null default 0
);
create index if not exists community_stories_recent on public.community_stories (created_at desc) where not hidden;

create table if not exists public.story_likes (
  story_id uuid not null references public.community_stories (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade,
  primary key (story_id, user_id)
);
create table if not exists public.story_reports (
  story_id uuid not null references public.community_stories (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade,
  reason   text,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

alter table public.community_stories enable row level security;
alter table public.story_likes enable row level security;
alter table public.story_reports enable row level security;
revoke all on public.community_stories, public.story_likes, public.story_reports from anon, authenticated;

-- Leer: solo las publicadas y solo estas columnas (nunca quién la escribió por dentro).
grant select (id, author, title, body, lesson, created_at, likes) on public.community_stories to anon, authenticated;
drop policy if exists "Ver historias publicadas" on public.community_stories;
create policy "Ver historias publicadas" on public.community_stories for select to anon, authenticated using (not hidden);

create or replace function public.post_story(p_title text, p_body text, p_lesson text, p_anonymous boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  t text := public.lr_clean(p_title, 90);
  b text := left(btrim(coalesce(p_body, '')), 1500);
  l text := nullif(public.lr_clean(p_lesson, 140), '');
  a text;
  sid uuid;
begin
  if char_length(t) < 5 then raise exception 'title_too_short'; end if;
  if char_length(b) < 80 then raise exception 'body_too_short'; end if;
  if (select count(*) from public.community_stories where user_id = me and created_at > now() - interval '1 day') >= 3 then
    raise exception 'too_many_today';
  end if;
  if coalesce(p_anonymous, false) then
    a := 'Anónimo';
  else
    select nickname into a from public.profiles where user_id = me;
    if a is null then raise exception 'needs_nickname'; end if;
  end if;
  insert into public.community_stories (user_id, author, title, body, lesson) values (me, a, t, b, l) returning id into sid;
  return json_build_object('id', sid);
end $$;

create or replace function public.delete_my_story(p_story uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.community_stories where id = p_story and user_id = public.lr_uid();
end $$;

create or replace function public.my_story_marks() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'mine', coalesce((select json_agg(id) from public.community_stories where user_id = auth.uid()), '[]'::json),
    'liked', coalesce((select json_agg(story_id) from public.story_likes where user_id = auth.uid()), '[]'::json))
$$;

create or replace function public.like_story(p_story uuid, p_like boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  n int;
begin
  if p_like then
    insert into public.story_likes (story_id, user_id) values (p_story, me) on conflict do nothing;
  else
    delete from public.story_likes where story_id = p_story and user_id = me;
  end if;
  update public.community_stories set likes = (select count(*) from public.story_likes where story_id = p_story)
  where id = p_story returning likes into n;
  return coalesce(n, 0);
end $$;

create or replace function public.report_story(p_story uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
begin
  insert into public.story_reports (story_id, user_id, reason) values (p_story, me, public.lr_clean(p_reason, 200)) on conflict do nothing;
  update public.community_stories
  set reports = (select count(*) from public.story_reports where story_id = p_story),
      hidden = hidden or (select count(*) from public.story_reports where story_id = p_story) >= 3
  where id = p_story;
end $$;

-- ---------------------------------------------------------------------------
-- Foto del día: cada uno comparte una foto al día con la gente de sus ligas.
-- Las fotos de HOY de los demás solo se ven si tú ya has compartido la tuya hoy.
-- Archivos en Storage: league-photos/<user_id>/<día>-<algo>.jpg (bucket privado).
-- ---------------------------------------------------------------------------
create table if not exists public.league_photos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null,
  path       text not null,
  caption    text not null default '' check (char_length(caption) <= 120),
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index if not exists league_photos_day on public.league_photos (day);

create table if not exists public.photo_reactions (
  photo_id   uuid not null references public.league_photos (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  emoji      text not null,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_id)
);

alter table public.league_photos enable row level security;
alter table public.photo_reactions enable row level security;
revoke all on public.league_photos, public.photo_reactions from anon, authenticated;

create or replace function public.lr_shares_league(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.league_members x join public.league_members y on y.league_id = x.league_id
                 where x.user_id = a and y.user_id = b)
$$;

create or replace function public.lr_posted(p_user uuid, d date) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.league_photos where user_id = p_user and day = d)
$$;

-- ¿Puede «viewer» ver la foto de «owner» de ese día?
create or replace function public.lr_photo_visible(viewer uuid, owner uuid, d date) returns boolean
language sql stable security definer set search_path = '' as $$
  select viewer = owner
      or (public.lr_shares_league(viewer, owner) and (d < public.lr_today() or public.lr_posted(viewer, public.lr_today())))
$$;

-- La usa la regla de Storage: solo se descargan fotos registradas que puedes ver.
create or replace function public.lr_can_see_league_file(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.league_photos p where p.path = p_name and public.lr_photo_visible(auth.uid(), p.user_id, p.day))
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('league-photos', 'league-photos', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "life-reset: ver fotos de mi liga" on storage.objects;
create policy "life-reset: ver fotos de mi liga" on storage.objects
  for select to authenticated using (
    bucket_id = 'league-photos'
    and ((storage.foldername(name))[1] = (select auth.uid()::text) or public.lr_can_see_league_file(name)));

drop policy if exists "life-reset: subir mi foto del día" on storage.objects;
create policy "life-reset: subir mi foto del día" on storage.objects
  for insert to authenticated with check (bucket_id = 'league-photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "life-reset: borrar mi foto del día" on storage.objects;
create policy "life-reset: borrar mi foto del día" on storage.objects
  for delete to authenticated using (bucket_id = 'league-photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

-- Comparte (o cambia) tu foto de hoy. Devuelve la ruta de la anterior para borrarla.
create or replace function public.share_day_photo(p_path text, p_caption text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
  old text;
  r public.league_photos;
begin
  perform public.lr_require_profile(me);
  if p_path !~ ('^' || me::text || '/' || d::text || '-[a-z0-9]{4,20}\.jpg$') then
    raise exception 'bad_photo';
  end if;
  select path into old from public.league_photos where user_id = me and day = d;
  insert into public.league_photos (user_id, day, path, caption) values (me, d, p_path, public.lr_clean(p_caption, 120))
  on conflict (user_id, day) do update set path = excluded.path, caption = excluded.caption, created_at = now()
  returning * into r;
  if old is not null and old <> p_path then
    delete from public.photo_reactions where photo_id = r.id;
  end if;
  return json_build_object('id', r.id, 'old_path', case when old <> p_path then old end);
end $$;

create or replace function public.delete_day_photo(p_photo uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  pth text;
begin
  delete from public.league_photos where id = p_photo and user_id = me returning path into pth;
  return pth;
end $$;

-- Historias: las fotos de hoy y de ayer de la gente de una liga (no más: se ven y a vivir).
create or replace function public.league_photos(p_league uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  d date := public.lr_today();
begin
  if not public.lr_is_member(p_league, me) then
    raise exception 'not_member';
  end if;
  return json_build_object(
    'today', d,
    'posted_today', public.lr_posted(me, d),
    'photos', coalesce((
      select json_agg(x order by x.day desc, x.mine desc, x.created_at desc) from (
        select p.id, p.day, p.created_at, p.user_id as owner, pr.nickname, pr.avatar_path as avatar, p.user_id = me as mine, p.caption,
               not public.lr_photo_visible(me, p.user_id, p.day) as locked,
               case when public.lr_photo_visible(me, p.user_id, p.day) then p.path end as path,
               coalesce((select json_object_agg(e.emoji, e.n) from (select emoji, count(*) n from public.photo_reactions where photo_id = p.id group by emoji) e), '{}'::json) as reactions,
               (select emoji from public.photo_reactions where photo_id = p.id and user_id = me) as my_reaction,
               case when p.user_id = me then coalesce((
                 select json_agg(json_build_object('nickname', rp.nickname, 'avatar', rp.avatar_path, 'emoji', r.emoji) order by r.created_at desc)
                 from public.photo_reactions r join public.profiles rp on rp.user_id = r.user_id where r.photo_id = p.id), '[]'::json) end as reactors
        from public.league_photos p
        join public.league_members m on m.user_id = p.user_id and m.league_id = p_league
        join public.profiles pr on pr.user_id = p.user_id
        where p.day >= d - 1
      ) x), '[]'::json)
  );
end $$;

create or replace function public.react_photo(p_photo uuid, p_emoji text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  ph public.league_photos;
begin
  select * into ph from public.league_photos where id = p_photo;
  if ph.id is null or ph.user_id = me or not public.lr_photo_visible(me, ph.user_id, ph.day) then
    raise exception 'not_allowed';
  end if;
  if p_emoji is null or p_emoji = '' then
    delete from public.photo_reactions where photo_id = p_photo and user_id = me;
  elsif p_emoji in ('🔥', '👏', '😂', '😍', '💪') then
    insert into public.photo_reactions (photo_id, user_id, emoji) values (p_photo, me, p_emoji)
    on conflict (photo_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  else
    raise exception 'not_allowed';
  end if;
end $$;

-- Para la pantalla de Hoy: qué ha hecho hoy la gente de tus ligas y quién ha reaccionado a tu foto.
create or replace function public.friends_today() returns json
language sql stable security definer set search_path = '' as $$
  with me as (select public.lr_uid() as id, public.lr_today() as d),
  friends as (
    select distinct y.user_id from public.league_members x
    join public.league_members y on y.league_id = x.league_id
    where x.user_id = (select id from me) and y.user_id <> (select id from me)
  )
  select json_build_object(
    'leagues', (select count(*) from public.league_members where user_id = (select id from me)),
    'me', (select json_build_object(
      'played', coalesce(ds.base, 0) > 0,
      'posted', public.lr_posted((select id from me), (select d from me)),
      'mission', coalesce(ds.mission, false),
      'points', coalesce(ds.total, 0),
      'avatar', (select avatar_path from public.profiles where user_id = (select id from me)))
      from (select 1) one left join public.day_scores ds on ds.user_id = (select id from me) and ds.day = (select d from me)),
    'reactions', coalesce((
      select json_agg(json_build_object('nickname', rp.nickname, 'avatar', rp.avatar_path, 'emoji', r.emoji) order by r.created_at desc)
      from public.league_photos lp
      join public.photo_reactions r on r.photo_id = lp.id
      join public.profiles rp on rp.user_id = r.user_id
      where lp.user_id = (select id from me) and lp.day = (select d from me)), '[]'::json),
    'friends', coalesce((
      select json_agg(json_build_object(
        'nickname', p.nickname,
        'avatar', p.avatar_path,
        'played', coalesce(ds.base, 0) > 0,
        'mission', coalesce(ds.mission, false),
        'points', coalesce(ds.total, 0),
        'posted', public.lr_posted(f.user_id, (select d from me))) order by coalesce(ds.total, 0) desc, p.nickname)
      from friends f
      join public.profiles p on p.user_id = f.user_id
      left join public.day_scores ds on ds.user_id = f.user_id and ds.day = (select d from me)), '[]'::json))
$$;

-- ---------------------------------------------------------------------------
-- Foto de perfil: la ve la gente que comparte liga contigo. Archivos en avatars/<user_id>/avatar-<algo>.jpg.
-- ---------------------------------------------------------------------------
create or replace function public.lr_can_see_avatar(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.avatar_path = p_name and public.lr_shares_league(auth.uid(), p.user_id))
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];

drop policy if exists "life-reset: ver fotos de perfil" on storage.objects;
create policy "life-reset: ver fotos de perfil" on storage.objects
  for select to authenticated using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid()::text) or public.lr_can_see_avatar(name)));

drop policy if exists "life-reset: subir mi foto de perfil" on storage.objects;
create policy "life-reset: subir mi foto de perfil" on storage.objects
  for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "life-reset: borrar mi foto de perfil" on storage.objects;
create policy "life-reset: borrar mi foto de perfil" on storage.objects
  for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));

-- Pon (o quita, con null) tu foto de perfil. Devuelve la anterior para borrarla.
create or replace function public.set_avatar(p_path text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.lr_uid();
  old text;
begin
  perform public.lr_require_profile(me);
  if p_path is not null and p_path !~ ('^' || me::text || '/avatar-[a-z0-9]{4,20}\.jpg$') then
    raise exception 'bad_photo';
  end if;
  select avatar_path into old from public.profiles where user_id = me;
  update public.profiles set avatar_path = p_path where user_id = me;
  return json_build_object('avatar', p_path, 'old_path', case when old is distinct from p_path then old end);
end $$;

-- ---------------------------------------------------------------------------
-- Permisos de las funciones: solo usuarios con sesión (las internas, nadie desde fuera).
-- ---------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'lr_today()', 'lr_clean(text, int)', 'lr_uid()', 'lr_is_member(uuid, uuid)', 'lr_require_profile(uuid)',
    'lr_quiz_secs(text)', 'lr_day_questions(date)', 'lr_quiz_streak(uuid, date)', 'lr_multiplier(int)',
    'lr_quiz_expire(uuid, date)', 'lr_quiz_finish(uuid, date)', 'lr_reveal(public.quiz_plays)', 'lr_points(uuid, int)',
    'lr_shares_league(uuid, uuid)', 'lr_posted(uuid, date)', 'lr_photo_visible(uuid, uuid, date)',
    'lr_day_base(int, int, int, boolean, boolean)', 'lr_day_streak(uuid, date)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'get_my_profile()', 'set_nickname(text)', 'create_league(text, text)', 'join_league(text)', 'peek_league(text)',
    'leave_league(uuid)', 'kick_member(uuid, uuid)', 'my_leagues()', 'quiz_today()', 'quiz_start(int)',
    'quiz_answer(int, text)', 'league_standings(uuid, int)', 'my_year_summary(int)', 'post_story(text, text, text, boolean)',
    'delete_my_story(uuid)', 'my_story_marks()', 'like_story(uuid, boolean)', 'report_story(uuid, text)',
    'share_day_photo(text, text)', 'delete_day_photo(uuid)', 'league_photos(uuid)', 'react_photo(uuid, text)', 'friends_today()',
    'report_day(int, int, int, boolean, boolean)', 'set_avatar(text)',
    'lr_can_see_league_file(text)', 'lr_can_see_avatar(text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
