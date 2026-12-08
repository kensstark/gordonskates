import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider, useData } from './context/DataContext'
import { ErrorBanner, Spinner } from './components/ui'
import Welcome from './screens/Welcome'
import SignIn from './screens/SignIn'
import Onboarding from './screens/Onboarding'
import Today from './screens/Today'
import LogFood from './screens/LogFood'
import Pantry from './screens/Pantry'
import Recipes from './screens/Recipes'
import RecipeDetail from './screens/RecipeDetail'
import Shopping from './screens/Shopping'
import AskGordon from './screens/AskGordon'
import Account from './screens/Account'
import Privacy from './screens/Privacy'

/** Signed in (or local demo mode) and finished onboarding. */
function RequireReady() {
  const { ready, user } = useAuth()
  const { profile, loading, error, reload } = useData()
  if (!ready || (user && loading)) return <Spinner />
  if (!user) return <Navigate to="/" replace />
  if (error) return <div className="p-5 pt-safe"><ErrorBanner error="Could not load your data." onRetry={reload} /></div>
  if (!profile?.onboarded_at) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

function RequireUser() {
  const { ready, user } = useAuth()
  if (!ready) return <Spinner />
  if (!user) return <Navigate to="/sign-in" replace />
  return <Outlet />
}

function Entry() {
  const { ready, user, isLocalMode } = useAuth()
  const { profile, loading } = useData()
  if (!ready || (user && loading)) return <Spinner />
  if (user && profile?.onboarded_at) return <Navigate to="/today" replace />
  if (user && !isLocalMode) return <Navigate to="/onboarding" replace />
  return <Welcome />
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Entry />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route element={<RequireUser />}>
              <Route path="/onboarding" element={<Onboarding />} />
            </Route>
            <Route element={<RequireReady />}>
              <Route path="/today" element={<Today />} />
              <Route path="/log" element={<LogFood />} />
              <Route path="/pantry" element={<Pantry />} />
              <Route path="/recipes" element={<Recipes />} />
              <Route path="/recipe/:id" element={<RecipeDetail />} />
              <Route path="/shopping" element={<Shopping />} />
              <Route path="/ask" element={<AskGordon />} />
              <Route path="/account" element={<Account />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </DataProvider>
    </AuthProvider>
  )
}
