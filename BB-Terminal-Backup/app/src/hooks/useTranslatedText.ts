import { useQuery } from "@tanstack/react-query";
import { fetchTranslation } from "@/lib/api";
import { type Lang } from "@/lib/i18n";

interface UseTranslatedTextResult {
  text: string;
  isLoading: boolean;
}

export function useTranslatedText(
  source: string | undefined | null,
  lang: Lang
): UseTranslatedTextResult {
  const trimmed = source?.trim() ?? "";
  const enabled = lang === "ar" && trimmed.length > 0;

  const { data, isLoading } = useQuery<string>({
    queryKey: ["translate", lang, trimmed.slice(0, 80)],
    queryFn: () => fetchTranslation(trimmed, lang),
    enabled,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
  });

  const text = enabled && !isLoading ? (data ?? trimmed) : trimmed;
  return { text, isLoading: enabled && isLoading };
}
