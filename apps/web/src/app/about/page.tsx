import { InformationPage } from '@/components/layout/InformationPage';

export const metadata = { title: 'About the Cell | SLRTCE' };

export default function Page() {
  return <InformationPage
    title="About the Cell"
    introduction="The SLRTCE Training & Placement Cell brings together career preparation, placement notices and guidance for further study."
    photo="interview"
    topics={[["Career preparation","Explore workshops and training in engineering, communication and aptitude."],["Department contacts","Use the department directory to find the right person for your questions."]]}
    action={["Department Structure","/department-structure"]}
  />;
}
