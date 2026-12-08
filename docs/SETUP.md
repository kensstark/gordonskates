# Setting up Supabase

1. Create a project at [supabase.com](https://supabase.com) (region: Singapore is closest to Malaysia).
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and link the project:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push            # applies supabase/migrations
   ```
3. Get keys for the server-side services:
   - **Gemini**: create a key in Google AI Studio.
   - **USDA FoodData Central**: free key from https://fdc.nal.usda.gov/api-key-signup
4. Set the function secrets and deploy:
   ```bash
   cp supabase/functions/.env.example supabase/functions/.env   # fill it in; never commit it
   supabase secrets set --env-file supabase/functions/.env
   supabase functions deploy food-search food-barcode gordon-ai delete-account
   ```
5. In the dashboard, under **Authentication → Email**, enable email OTP and edit
   the "Magic link" template to show the code: `Your GordonSkates code is {{ .Token }}`.
   Set up custom SMTP before launch (the built-in sender is rate-limited).
6. Copy `.env.example` to `.env.local` and fill in the project URL and anon key
   (Project Settings → API).
7. `npm run dev`, sign in with your email, and you're on the full stack.

## iOS

```bash
npm run ios      # build + cap sync
npx cap open ios
```
Add `capacitor://localhost` to the function `ALLOWED_ORIGINS` secret (it is in
the default).
