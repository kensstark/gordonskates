import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, ShoppingBag, Sparkles } from 'lucide-react'
import BottomNav from '../components/BottomNav'
import { Button, EmptyState, ErrorBanner, Header } from '../components/ui'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { recipes } from '../data/recipes'
import { rankRecipes } from '../lib/pantry'
import { addShopping, suggestMeals } from '../services/api'

function MatchBadge({ percent }) {
  const tone = percent >= 80 ? 'bg-gs-green/10 text-gs-green' : percent >= 50 ? 'bg-gs-orange-pale text-gs-brown' : 'bg-cream-dark text-gs-gray'
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{percent}% in your kitchen</span>
}

export default function Recipes() {
  const navigate = useNavigate()
  const { pantry } = useData()
  const { isLocalMode } = useAuth()
  const ranked = useMemo(() => rankRecipes(recipes, pantry), [pantry])
  const [ideas, setIdeas] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [added, setAdded] = useState({})

  const getIdeas = async () => {
    setLoading(true); setError(null)
    try { setIdeas(await suggestMeals()) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const addMissing = async (idea, i) => {
    try {
      await addShopping(idea.missing.map((name) => ({ name, for_recipe: idea.name })))
      setAdded((a) => ({ ...a, [i]: true }))
    } catch (e) { setError(e.message) }
  }

  return (
    <main className="pb-28">
      <Header title="Cook with what you have" back={false}
        right={<button onClick={() => navigate('/shopping')} aria-label="Shopping list" className="rounded-full bg-gs-card p-2.5"><ShoppingBag size={18} /></button>} />
      <div className="space-y-5 px-5">
        <section className="rounded-3xl bg-gs-brown p-5 text-white">
          <div className="mb-1 flex items-center gap-2"><Sparkles size={18} aria-hidden /><h2 className="font-semibold">Ideas from Gordon</h2></div>
          <p className="mb-4 text-sm text-white/80">Three meals built around what's in your kitchen, using what expires first.</p>
          <Button onClick={getIdeas} loading={loading} disabled={isLocalMode || pantry.length === 0} className="w-full">
            {ideas ? 'Get new ideas' : 'Suggest meals'}
          </Button>
          {isLocalMode && <p className="mt-2 text-xs text-white/70">Needs an account.</p>}
          {!isLocalMode && pantry.length === 0 && <p className="mt-2 text-xs text-white/70">Add a few items to your kitchen first.</p>}
        </section>
        <ErrorBanner error={error} />

        {ideas?.map((idea, i) => (
          <details key={i} className="rounded-3xl bg-white p-4 shadow-sm">
            <summary className="cursor-pointer list-none">
              <p className="font-semibold">{idea.name}</p>
              <p className="mt-1 text-sm text-gs-gray">{idea.description}</p>
              <p className="mt-2 text-xs text-gs-gray">{idea.cookTimeMin ? `${idea.cookTimeMin} min · ` : ''}Uses {idea.uses.length} of your items{idea.missing.length ? ` · ${idea.missing.length} to buy` : ''}</p>
            </summary>
            <div className="mt-3 space-y-3 text-sm">
              {idea.missing.length > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-gs-card p-3">
                  <p>Need: {idea.missing.join(', ')}</p>
                  <Button variant="secondary" className="shrink-0 bg-white px-3 py-2 text-xs" disabled={added[i]} onClick={() => addMissing(idea, i)}>
                    {added[i] ? 'Added' : 'Add to list'}
                  </Button>
                </div>
              )}
              <ol className="list-decimal space-y-1.5 pl-5">{idea.steps.map((s, j) => <li key={j}>{s}</li>)}</ol>
              <p className="text-xs text-gs-gray">AI-generated. Check allergens and cook meat, fish and eggs thoroughly.</p>
            </div>
          </details>
        ))}

        <section>
          <h2 className="mb-3 font-serif text-2xl">Recipe library</h2>
          {recipes.length === 0 ? <EmptyState title="No recipes yet" /> : (
            <ul className="space-y-3">
              {ranked.map(({ recipe, match }) => (
                <li key={recipe.id}>
                  <button onClick={() => navigate(`/recipe/${recipe.id}`)} className="flex w-full items-center gap-3 rounded-3xl bg-white p-3 text-left shadow-sm">
                    <img src={recipe.image} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{recipe.name}</span>
                      <span className="mb-1 flex items-center gap-1 text-xs text-gs-gray"><Clock size={12} aria-hidden /> {recipe.cookTimeMin} min · {recipe.difficulty}</span>
                      <MatchBadge percent={match.percent} />
                      {match.usesSoon.length > 0 && <span className="ml-1 text-[11px] font-semibold text-gs-orange">uses {match.usesSoon[0]}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <BottomNav />
    </main>
  )
}
