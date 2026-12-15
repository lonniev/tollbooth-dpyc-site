import { APP_STORE_URL } from '../site';

export default function AppStoreBadge() {
  return (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noreferrer"
      className="inline-block transition-transform hover:scale-[1.03]"
    >
      <img src="/app-store-badge.svg" alt="Download Pricing Studio on the App Store" className="h-12 w-auto" />
    </a>
  );
}
