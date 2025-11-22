// --- File: app/dashboard/layout.tsx ---
// We import from '../components/ui/AutoLogout' because we are in 'app/dashboard'
import AutoLogout from '../../components/ui/AutoLogout';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AutoLogout>
      {children}
    </AutoLogout>
  );
}