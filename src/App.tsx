import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BareLayout, Layout } from './components/Layout'
import { AddFood } from './screens/AddFood'
import { Disclaimer, Privacy } from './screens/Legal'
import { Login } from './screens/Login'
import { Onboarding } from './screens/Onboarding'
import { Profile } from './screens/Profile'
import { RecipeEditor, Recipes } from './screens/Recipes'
import { Today } from './screens/Today'
import { Week } from './screens/Week'
import { AppStateProvider } from './state/AppState'
import { useApp } from './state/useApp'

/** Sends signed-out users to /login and new users to /onboarding. */
function Guard({ children }: { children: ReactNode }) {
  const { signedIn, onboarded, loading } = useApp()
  if (loading) return <Splash />
  if (!signedIn) return <Navigate to="/login" replace />
  if (!onboarded) return <Navigate to="/onboarding" replace />
  return children
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <img src="/pwa-192.png" alt="Loading" className="h-14 w-14 animate-pulse rounded-2xl" />
    </div>
  )
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<BareLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/add" element={<Guard><AddFood /></Guard>} />
            <Route path="/recipes/:id" element={<Guard><RecipeEditor /></Guard>} />
          </Route>
          <Route element={<Guard><Layout /></Guard>}>
            <Route path="/" element={<Today />} />
            <Route path="/week" element={<Week />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  )
}
