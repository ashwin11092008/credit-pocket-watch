<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI analysis runs only in server code (`src/lib/analysis.server.ts`) through `@lovable.dev/ai-gateway` with a Gemini model the user asked for; no Supabase Edge Functions and no direct Gemini key — this stack uses server functions and the gateway bills the workspace.
- The AI returns every text field in English and Hindi (`{ en, hi }`) and it is stored as-is in `emergency_reports.analysis`; the language switch only picks a side, it never re-calls the AI.
- No sign-in (demo mode): `support_resources` is read-only to browsers (anon SELECT); `emergency_reports` has no browser access at all because reports can hold personal details — every read and write of it goes through a validated server function using the admin client in `src/lib/reports.server.ts`.
- Reads go through `reportsQuery` / `resourcesQuery` (`src/lib/queries.ts`) with route loaders + `useSuspenseQuery`; invalidate `["reports"]` after any report write.
- Rules for counting, sorting and normalising reports live in `src/lib/domain.ts` and are covered by `src/test/domain.test.ts`.
- All visible text comes from `src/lib/i18n.tsx` (`t(key)`); add a key in both `en` and `hi`.
- Dates render with a fixed locale and India time zone (`formatTime`) so server and browser output match.
