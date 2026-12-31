import { InformationPage } from '@/components/layout/InformationPage';

export const metadata = { title: 'Placement Information | SLRTCE' };

export default function Page() {
  return <InformationPage
    title="Placement Information"
    introduction="Check the latest notices for placement updates. This portal provides information only."
    photo="notes"
    topics={[["Current drives","Coming soon · Dedicated drive summaries and flyers."],["Placement records","Coming soon · Year-wise reports and historical records."]]}
    action={["View announcements","/announcements"]}
  />;
}
