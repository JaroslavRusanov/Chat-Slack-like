import { Dropdown } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_NAMES,
  SUPPORTED_LANGUAGES,
  normalizeLanguage,
} from '../../locales/languages';
import type { Language } from '../../locales/languages';
import { changeLanguage } from '../../locales/i18n';

const LanguageSwitcher = () => {
  const { t, i18n } = useTranslation();
  const current = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LANGUAGE;
  const label = `${t('languageSwitcher.label')}: ${LANGUAGE_NAMES[current]}`;

  const handleSelect = (language: Language) => {
    if (language === current) return;
    void changeLanguage(language).catch((error: unknown) => {
      console.error(error);
    });
  };

  return (
    <Dropdown align="end">
      <Dropdown.Toggle
        variant="link"
        className="text-decoration-none px-2"
        aria-label={label}
      >
        {current.toUpperCase()}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {SUPPORTED_LANGUAGES.map((language) => (
          <Dropdown.Item
            key={language}
            active={language === current}
            onClick={() => handleSelect(language)}
          >
            {LANGUAGE_NAMES[language]}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default LanguageSwitcher;
