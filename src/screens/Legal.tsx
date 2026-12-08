import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

/** Last time these texts changed. Update it whenever you edit them. */
const UPDATED = 'December 5, 2026'
const REPO = 'https://github.com/efeaslantr/meal-planner'

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <article className="space-y-4 text-sm leading-relaxed text-slate-700">
      <header className="flex items-center gap-2">
        <button aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 rounded-full p-2 hover:bg-slate-200/60">
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500">Last updated {UPDATED}</p>
        </div>
      </header>
      {children}
    </article>
  )
}

const H = ({ children }: { children: ReactNode }) => <h2 className="pt-2 font-semibold text-slate-900">{children}</h2>

export function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        Macro Meal Planner is a personal, non-commercial project. This page explains what it stores about you, why, and how you stay in control. In
        short: we store only what the app needs to work, we never sell or share it for advertising, and you can download or delete everything at any
        time.
      </p>

      <H>What we store</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <b>Account:</b> your email address and a securely hashed password. A guest account has neither; it only lives in this browser.
        </li>
        <li>
          <b>Profile (health data):</b> sex, date of birth, height, weight, activity level and goal, plus the daily targets calculated from them.
        </li>
        <li>
          <b>What you log:</b> custom foods, recipes and your meal plan.
        </li>
        <li>
          <b>On your device:</b> your sign-in session, kept in the browser&apos;s local storage. There are no tracking or advertising cookies.
        </li>
      </ul>

      <H>Why, and on what basis</H>
      <p>
        We use this data only to calculate your targets and show your meals and totals. Your body measurements count as health data, so we ask for
        your explicit consent during setup (GDPR Art. 9(2)(a)). You can withdraw consent at any time by deleting your account.
      </p>

      <H>Who processes it</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <b>Supabase</b> stores the database and handles sign-in. Servers in the EU (Ireland).
        </li>
        <li>
          <b>Vercel</b> hosts the app and its server functions.
        </li>
        <li>
          <b>USDA FoodData Central</b> receives the food names you search for, sent from our server. It never receives your account or profile.
        </li>
      </ul>
      <p>Only you can read your data. The database enforces this with row-level security.</p>

      <H>How long we keep it</H>
      <p>Until you delete your account. Deleting removes your profile, targets, custom foods, recipes and meal plan straight away.</p>

      <H>Your rights</H>
      <p>
        You can see and edit your data in the app, download it as a file (Profile → Export my data) and delete it (Profile → Delete account). You also
        have the right to object, to restrict processing and to complain to your data protection authority.
      </p>

      <H>Age</H>
      <p>The app is for adults (18+). It does not calculate targets for anyone younger.</p>

      <H>Contact</H>
      <p>
        Questions about your data: open an issue on the{' '}
        <a href={REPO} className="font-medium text-brand-700 underline" target="_blank" rel="noreferrer">
          project&apos;s GitHub page
        </a>
        .
      </p>

      <p className="pt-2">
        See also the{' '}
        <Link to="/disclaimer" className="font-medium text-brand-700 underline">
          health disclaimer
        </Link>
        .
      </p>
    </LegalPage>
  )
}

export function Disclaimer() {
  return (
    <LegalPage title="Health disclaimer">
      <p>
        <b>This app is not medical advice.</b> It gives general estimates for healthy adults and does not replace a doctor or a registered
        dietitian.
      </p>

      <H>How the numbers are made</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Calorie needs come from the Mifflin-St Jeor equation and a standard activity factor. Real needs vary from person to person, often by
          10% or more.
        </li>
        <li>Food values come from USDA FoodData Central or from what you type in. Labels, recipes and portions differ, so totals are estimates.</li>
        <li>The app warns you when a target falls below your estimated resting energy needs, and never suggests one for anyone under 18.</li>
      </ul>

      <H>Talk to a professional first if you</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>are pregnant or breastfeeding,</li>
        <li>have or have had an eating disorder,</li>
        <li>have diabetes, kidney disease or another medical condition, or take medication that is affected by diet,</li>
        <li>plan a large or fast change in weight.</li>
      </ul>

      <p>If tracking food makes you anxious or affects your relationship with eating, take a break and talk to someone you trust or a professional.</p>

      <p className="pt-2">
        See also the{' '}
        <Link to="/privacy" className="font-medium text-brand-700 underline">
          privacy policy
        </Link>
        .
      </p>
    </LegalPage>
  )
}

/** Small footer links shown on login, onboarding and profile. */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <p className={`text-center text-xs text-slate-500 ${className}`}>
      <Link to="/privacy" className="underline hover:text-slate-700">
        Privacy
      </Link>
      {' · '}
      <Link to="/disclaimer" className="underline hover:text-slate-700">
        Health disclaimer
      </Link>
    </p>
  )
}
