import { LanguageShowcasePage } from '../Languages/LanguageShowcasePage';

export function EnglishPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return <LanguageShowcasePage language="english" onNavigate={onNavigate} />;
}
