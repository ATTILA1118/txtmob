import Hero from '../components/home/Hero';
import PromoSection from '../components/home/PromoSection';
import { NavigationState } from '../lib/types';

interface HomePageProps {
  onNavigate: (state: NavigationState) => void;
}

export default function HomePage({ onNavigate }: HomePageProps) {
  return (
    <main>
      <Hero onNavigate={onNavigate} />
      <PromoSection onNavigate={onNavigate} />
    </main>
  );
}
