import { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ButtonEditor from './pages/ButtonEditor';
import Profiles from './pages/Profiles';

export type Route = 'dashboard' | 'editor' | 'profiles';

export default function App() {
  const init = useStore((s) => s.init);
  const [route, setRoute] = useState<Route>('dashboard');

  useEffect(() => { init(); }, [init]);

  return (
    <div className="flex h-screen bg-charcoal">
      <Sidebar route={route} onNavigate={setRoute} />
      <main className="flex-1 overflow-y-auto p-6">
        {route === 'dashboard' && <Dashboard />}
        {route === 'editor' && <ButtonEditor />}
        {route === 'profiles' && <Profiles />}
      </main>
    </div>
  );
}
