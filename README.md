# Wefrigerator

[Open the community fridge map](https://wefrigerator.com/) · [Data sources and licenses](https://wefrigerator.com/data-sources) · [Companion Pico firmware](https://github.com/reckziegelwilliam/community-fridge-temp-door-sensor-firmware)

Before carrying groceries across town, look up a community fridge or pantry and check its latest update. Neighbors can post a photo, say what is available and request missing items. A timestamp tells you how recent the report is. Stock can change between visits.

## Explore the app

| Task | Where it happens |
| --- | --- |
| Find a location and inspect its history | [Map and list](app/page.tsx) and [fridge details](app/fridge/%5Bid%5D/page.tsx) |
| Record a visit | [Update form](app/update/%5BfridgeId%5D/page.tsx) |
| Ask for supplies | [Item requests](app/requests/%5BfridgeId%5D/new/page.tsx) |
| Plan volunteer stops | [Volunteer routes](app/volunteer/routes/page.tsx) |

## Run a local copy

Use Node.js, npm and a dedicated Supabase development project. Keep test locations and photos separate from the public map.

```sh
npm ci
cp .env.example .env.local
```

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` using the development project. Keep service-role keys out of public variables.
2. Review and apply [the SQL migrations](supabase/migrations/) in numbered order. They cover the base schema, row policies, storage, external sources, route notes and notifications. For a fresh test database, review [the optional seed data](supabase/seed.sql).
3. Run `npm run dev` and open [the local map](http://localhost:3000). Check the map and list against the same sample location.
4. Run `npm run type-check` and `npm run build` before submitting a change. For map or form changes, describe what a visitor and a signed-in contributor each see.

The web app displays community reports. The separate Raspberry Pi Pico project reads a door switch and a temperature sensor over USB. A listing on this map does not imply that a sensor is installed.

## License and data

The [MIT License](LICENSE) covers Wefrigerator’s original code. Maps, imported directories, individual photos, community submissions and third-party components have separate terms. Review [source attribution](app/data-sources/page.tsx) before reusing data.

Thank you to the fridge organizers, volunteers and open-source contributors who make this work possible.
