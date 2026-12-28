import { LanguageShowcasePage } from '../Languages/LanguageShowcasePage';

export function AssamesePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <LanguageShowcasePage language="assamese" onNavigate={onNavigate} />;
}
