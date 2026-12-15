import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";

const labels = defineTranslations({
  resources: {
    en: { title: "Session Deck" },
    ko: { title: "Session Deck" },
  },
});
export function useLabel() {
  const { locale } = useTranslation(labels);
  return (english: string, korean: string) =>
    locale.startsWith("ko") ? korean : english;
}
