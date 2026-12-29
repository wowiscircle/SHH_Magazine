insert into public.placements (name, active)
values ('胸腔科', true)
on conflict (name) do update set active = true where not placements.active;
