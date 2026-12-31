import { InformationPage } from '@/components/layout/InformationPage';

export const metadata = { title: 'Internship / OJT | SLRTCE' };

export default function Page() {
  return <InformationPage
    title="Internship / OJT"
    introduction="Internships and on-the-job training give students a chance to apply their engineering skills in a workplace."
    photo="team"
    topics={[["Industry opportunities","Coming soon · Approved company information and internship notices."],["Year-wise records","Coming soon · Internship and OJT records by academic year."]]}
    action={["Explore training programs","/training"]}
  />;
}
