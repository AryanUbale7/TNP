import { InformationPage } from '@/components/layout/InformationPage';

export const metadata = { title: 'Test Your Skills | SLRTCE' };

export default function Page() {
  return <InformationPage
    title="Test Your Skills"
    introduction="Prepare for aptitude and programming assessments with the available training resources. External assessments are coming soon."
    photo="coding"
    topics={[["Krishna Platform","Online Aptitude · Coming soon"],["Aryan Platform","Online Technical Programming · Coming soon"]]}
    action={["Explore training programs","/training"]}
  />;
}
