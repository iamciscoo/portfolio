import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
export function Signoff({ brand }: { brand: string }) {
  const t = useTranslations("demo");
  return (
    <footer className="studio-signoff demo-wrap">
      <a href="#demo-main">
        {brand} <ArrowUp size={16} />
      </a>
      <span>{t("label")}</span>
    </footer>
  );
}
