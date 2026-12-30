import { App } from './App'
import { isCloudConfigured, supabase } from './lib/supabase'
import { AppStoreProvider } from './state/AppStore'
import { CloudRoot } from './state/CloudRoot'

/**
 * Con Supabase configurado se exige sesión y los datos viven en la nube.
 * Sin configuración, la app funciona en modo local como siempre.
 */
export function Root() {
  if (!isCloudConfigured || !supabase) {
    return (
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    )
  }
  return <CloudRoot client={supabase} />
}
