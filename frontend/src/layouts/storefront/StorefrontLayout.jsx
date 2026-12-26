import { Outlet } from 'react-router-dom';
import StoreHeader from '../../components/storefront/StoreHeader';
import StoreFooter from '../../components/storefront/StoreFooter';

export default function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StoreHeader />
      <main className="w-full flex-1"><Outlet /></main>
      <StoreFooter />
    </div>
  );
}
