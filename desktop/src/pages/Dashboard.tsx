import { Smartphone, Usb, Cpu, MemoryStick, Layers, Grid3x3 } from 'lucide-react';
import { useStore } from '../store/useStore';

function StatCard({ icon: Icon, label, value, ok }: { icon: typeof Smartphone; label: string; value: string; ok?: boolean }) {
  return (
    <div className="glass rounded-xl p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${ok === undefined ? 'bg-surface2' : ok ? 'bg-accent/15 text-accent' : 'bg-red-500/10 text-red-400'}`}>
        <Icon size={18} strokeWidth={1.75} />
      </div>
      <div>
        <div className="text-xs text-neutral-500">{label}</div>
        <div className="text-sm font-medium text-neutral-200">{value}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { adbStatus, wsClientConnected, pc, buttons, profiles, activeProfileId } = useStore();
  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-neutral-100">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={Usb} label="USB / ADB" value={adbStatus} ok={adbStatus === 'connected'} />
        <StatCard icon={Smartphone} label="Samsung Device" value={wsClientConnected ? 'Connected' : 'Waiting for phone'} ok={wsClientConnected} />
        <StatCard icon={Layers} label="Active Profile" value={activeProfile?.name ?? '—'} />
        <StatCard icon={Grid3x3} label="Configured Buttons" value={String(buttons.length)} />
        <StatCard icon={Cpu} label="CPU" value={`${pc.cpu.toFixed(0)}%`} />
        <StatCard icon={MemoryStick} label="RAM" value={`${pc.ram.toFixed(0)}%`} />
      </div>

      <div className="glass rounded-xl p-5">
        <h2 className="text-sm font-medium text-neutral-300 mb-2">Connecting your phone</h2>
        <ol className="text-sm text-neutral-400 space-y-1.5 list-decimal list-inside">
          <li>Plug the Samsung phone into this PC with a USB cable.</li>
          <li>Enable USB debugging on the phone (Settings → Developer options) and accept the RSA prompt.</li>
          <li>Open the Stream Deck app on the phone — it connects automatically over the cable.</li>
        </ol>
      </div>
    </div>
  );
}
