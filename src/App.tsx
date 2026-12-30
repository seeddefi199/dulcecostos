import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { HomePage } from './pages/HomePage'
import { IngredientsPage } from './pages/IngredientsPage'
import { RecipesPage } from './pages/RecipesPage'
import { RecipeEditorPage } from './pages/RecipeEditorPage'
import { BackupPage } from './pages/BackupPage'
import { PurchasesPage } from './pages/PurchasesPage'
import { NotFoundPage } from './pages/NotFoundPage'

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/recetas" element={<RecipesPage />} />
        <Route path="/recetas/nueva" element={<RecipeEditorPage />} />
        <Route path="/recetas/:id" element={<RecipeEditorPage />} />
        <Route path="/ingredientes" element={<IngredientsPage />} />
        <Route path="/compras" element={<PurchasesPage />} />
        <Route path="/respaldo" element={<BackupPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
