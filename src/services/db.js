// ─── Data Access Layer ────────────────────────────────────────────────────────
// All screens import data from here, not from individual data files.
// When a database or REST API is ready, swap out the imports below —
// screens don't need to change.

export { recipes }              from '../data/mockRecipes'
export { deals, stores }        from '../data/mockDeals'
export { inventory }            from '../data/mockInventory'
export { shoppingList }         from '../data/mockShoppingList'
export { user, allUsers }       from '../data/mockUser'
