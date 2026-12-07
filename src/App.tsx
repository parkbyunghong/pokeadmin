import { AdminProvider, useAdmin } from '@/context/AdminContext';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { MembersPage } from '@/pages/MembersPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { AuctionsPage } from '@/pages/AuctionsPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { SettlementsPage } from '@/pages/SettlementsPage';
import { CommunityPage } from '@/pages/CommunityPage';

function AdminContent() {
  const { activeSection } = useAdmin();

  switch (activeSection) {
    case 'members':
      return <MembersPage />;
    case 'products':
      return <ProductsPage />;
    case 'auctions':
      return <AuctionsPage />;
    case 'orders':
      return <OrdersPage />;
    case 'settlements':
      return <SettlementsPage />;
    case 'community':
      return <CommunityPage />;
    default:
      return <MembersPage />;
  }
}

export function App() {
  return (
    <AdminProvider>
      <AdminLayout>
        <AdminContent />
      </AdminLayout>
    </AdminProvider>
  );
}

export default App;
