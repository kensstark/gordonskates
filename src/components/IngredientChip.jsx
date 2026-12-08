const categoryIcons = {
  Protein: '🥩',
  Vegetables: '🥦',
  Carbs: '🌾',
  Fats: '🫒',
  Dairy: '🥛',
  Flavour: '🧄',
}

export default function IngredientChip({ ingredient }) {
  const isExpiring = ingredient.daysLeft <= 2

  return (
    <div className="rounded-2xl bg-gs-card p-3 relative">
      {ingredient.lowStock && (
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-400" />
      )}
      <div className="text-xl mb-1">{categoryIcons[ingredient.category] || '🍽️'}</div>
      <p className="text-xs font-semibold text-gs-brown leading-tight">{ingredient.name}</p>
      <p className="text-[11px] text-gs-gray mt-0.5">{ingredient.quantity}</p>
      {isExpiring && (
        <span className="inline-block mt-1 text-[9px] font-bold uppercase bg-red-100 text-red-500 rounded-full px-2 py-0.5">
          Expiring
        </span>
      )}
    </div>
  )
}
