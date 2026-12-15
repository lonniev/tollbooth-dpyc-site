import GettingStarted from '../components/GettingStarted';
import Hero from '../components/Hero';
import HowItWorks from '../components/HowItWorks';
import LiveOperators from '../components/LiveOperators';
import Quickstart from '../components/Quickstart';
import TechStack from '../components/TechStack';

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Quickstart />
      <GettingStarted />
      <LiveOperators />
      <TechStack />
    </>
  );
}
