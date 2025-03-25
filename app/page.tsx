import dynamic from 'next/dynamic';

// Use dynamic import with ssr: false for the control panel
const TeleoperationPanel = dynamic(() => import('@/components/TeleoperationPanel'), {
  ssr: false,
});

export default function Home() {
  return <TeleoperationPanel />;
}