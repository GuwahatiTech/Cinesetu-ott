import { LanguageShowcasePage } from '../Languages/LanguageShowcasePage';

export function HindiPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <LanguageShowcasePage language="hindi" onNavigate={onNavigate} />;
}
