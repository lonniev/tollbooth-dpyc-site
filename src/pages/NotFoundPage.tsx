import { PageHeader } from '../components/PageHeader';
import SiteLink from '../components/SiteLink';

export default function NotFoundPage() {
  return (
    <>
      <PageHeader kicker="404" title="Not on this site" lede="The address does not match a page." />
      <p className="px-6 py-10">
        <SiteLink href="/" className="text-brand-300 underline underline-offset-4">
          Front door
        </SiteLink>
      </p>
    </>
  );
}
