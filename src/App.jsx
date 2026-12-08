import { HashRouter as BrowserRouter, Routes, Route } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AppProvider } from './context/AppContext'
import Splash from './screens/Splash'
import OnboardingGoals from './screens/OnboardingGoals'
import OnboardingMetrics from './screens/OnboardingMetrics'
import OnboardingLifestyle from './screens/OnboardingLifestyle'
import OnboardingStores from './screens/OnboardingStores'
import Home from './screens/Home'
import Recipes from './screens/Recipes'
import AddIngredient from './screens/AddIngredient'
import AskGordon from './screens/AskGordon'
import Stores from './screens/Stores'
import Meals from './screens/Meals'
import RecipeDetail from './screens/RecipeDetail'
import DealDetail from './screens/DealDetail'
import OnboardingKitchen from './screens/OnboardingKitchen'

export default function App() {
  return (
    <AppProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/onboarding/goals" element={<OnboardingGoals />} />
        <Route path="/onboarding/metrics" element={<OnboardingMetrics />} />
        <Route path="/onboarding/lifestyle" element={<OnboardingLifestyle />} />
        <Route path="/onboarding/stores" element={<OnboardingStores />} />
        <Route path="/onboarding/kitchen" element={<OnboardingKitchen />} />
        <Route path="/home" element={<Home />} />
        <Route path="/recipes" element={<Recipes />} />
        <Route path="/add" element={<AddIngredient />} />
        <Route path="/ask" element={<AskGordon />} />
        <Route path="/stores" element={<Stores />} />
        <Route path="/meals" element={<Meals />} />
        <Route path="/recipe/:id" element={<RecipeDetail />} />
        <Route path="/deal/:id" element={<DealDetail />} />
      </Routes>
    </BrowserRouter>
    </AppProvider>
  )
}
