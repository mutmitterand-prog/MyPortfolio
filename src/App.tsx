import { useState, useCallback } from 'react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { IntroPreloader } from './components/IntroPreloader';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ShowreelSection } from './components/ShowreelSection';
import { ServicesSection } from './components/ServicesSection';
import { ExpertiseSection } from './components/ExpertiseSection';
import { SocialProofSection } from './components/SocialProofSection';
import { ChallengeSection } from './components/ChallengeSection';
import { BookingAndContactSection } from './components/BookingAndContactSection';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { PortfolioQrModal } from './components/PortfolioQrCode';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';

function PortfolioMainContent({ introDone }: { introDone: boolean }) {
  const { profile } = usePortfolio();

  return (
    <main>
      <HeroSection introDone={introDone} />
      {profile.showProjects && <ProjectsSection />}
      {profile.showShowreel && <ShowreelSection />}
      {profile.showServices && <ServicesSection />}
      {profile.showExpertise && <ExpertiseSection />}
      {(profile.showTimeline || profile.showTestimonials) && <SocialProofSection />}
      {profile.showChallenge && <ChallengeSection />}
      <BookingAndContactSection />
    </main>
  );
}

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  return (
    <FirebaseErrorBoundary>
      <PortfolioProvider>
        <div className="relative min-h-screen bg-[#f2f2ef] text-[#121212]">
          <AmbientBackdrop />
          <div className="relative z-10">
            <IntroPreloader onComplete={handleIntroComplete} />
            <Navbar introDone={introDone} />
            <PortfolioMainContent introDone={introDone} />
            <PortfolioQrModal />
            <CustomizerDrawer />
          </div>
        </div>
      </PortfolioProvider>
    </FirebaseErrorBoundary>
  );
}
