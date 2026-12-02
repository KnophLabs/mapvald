import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { setLocale, SupportedLocale } from "../lib/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Languages } from "lucide-react";

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher = ({ compact = false }: LanguageSwitcherProps): ReactElement => {
  const { t, i18n } = useTranslation();
  const current = i18n.language?.startsWith("nb") ? SupportedLocale.Nb : SupportedLocale.En;
  const shortLabel = current === SupportedLocale.Nb ? "NO" : "EN";

  const onChange = (v: string): void => {
    void setLocale(v as SupportedLocale);
  };

  return (
    <Select value={current} onValueChange={onChange}>
      <SelectTrigger
        id="LanguageSwitcher"
        className={compact ? "h-9 w-[88px] sm:w-[130px]" : "h-10 w-[160px]"}
        aria-label={t("language")}
      >
        <Languages className="mr-1 h-4 w-4 shrink-0" />
        <span className="truncate">{compact ? shortLabel : <SelectValue />}</span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={SupportedLocale.En}>English</SelectItem>
        <SelectItem value={SupportedLocale.Nb}>Norsk bokmål</SelectItem>
      </SelectContent>
    </Select>
  );
};
