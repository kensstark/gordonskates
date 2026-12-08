import { Header } from '../components/ui'

// Plain-language privacy notice. Review with a qualified adviser before launch
// (Malaysia PDPA 2010 and its 2024 amendments, plus App Store requirements).
export default function Privacy() {
  return (
    <main className="pb-12">
      <Header title="Privacy policy" subtitle="Last updated 8 December 2026" />
      <article className="space-y-4 px-5 text-sm leading-relaxed">
        <p><strong>Draft.</strong> This notice describes how the app works today and must be reviewed before public launch.</p>
        <h2 className="font-semibold">What we collect</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email address, to sign you in.</li>
          <li>What you choose to log: foods you eat, items in your kitchen, your shopping list, goals, diet and allergies.</li>
          <li>Only with your consent: birth year, sex, height, weight and activity level, used to estimate daily targets.</li>
          <li>Photos you choose to scan are sent to our AI provider to identify food, and are not stored by us.</li>
        </ul>
        <h2 className="font-semibold">How it's used</h2>
        <p>To show your nutrition totals, suggest meals and answer your questions. We don't sell your data or use it for advertising.</p>
        <h2 className="font-semibold">Who processes it</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Supabase: database and sign-in.</li>
          <li>Google Gemini: AI chat, photo scanning and meal ideas. Your profile summary and kitchen list are sent with AI requests.</li>
          <li>USDA FoodData Central and Open Food Facts: food searches (search terms only, never your identity).</li>
        </ul>
        <h2 className="font-semibold">Your choices</h2>
        <p>In Account you can change your targets, withdraw health-data consent (which deletes those details), download all your data, or delete your account and everything in it.</p>
        <h2 className="font-semibold">Not medical advice</h2>
        <p>GordonSkates gives general information. It is for adults (18+) and does not diagnose or treat any condition.</p>
        <h2 className="font-semibold">Data sources</h2>
        <p>Food data from USDA FoodData Central (public domain) and Open Food Facts (Open Database Licence).</p>
      </article>
    </main>
  )
}
