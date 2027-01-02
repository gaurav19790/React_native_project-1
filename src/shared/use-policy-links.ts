import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

const pages = {
  privacy: process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL,
  terms: process.env.EXPO_PUBLIC_TERMS_URL,
  deletion: process.env.EXPO_PUBLIC_DELETION_URL,
};

// Validate the public pages before offering a paid subscription. An unprovisioned
// hosting site or a generic website privacy policy must never unlock checkout.
export function usePolicyLinks(visible: boolean) {
  const [published, setPublished] = useState<Partial<typeof pages>>({});
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!visible || Platform.OS === 'web') return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const read = async (url: string | undefined, title: RegExp) => {
      if (!url?.startsWith('https://')) return undefined;
      try {
        const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
        if (!response.ok) return undefined;
        const html = await response.text();
        return html.includes('com.gaurav19790.gymcoach') && title.test(html) ? url : undefined;
      } catch {
        return undefined;
      }
    };
    void Promise.all([
      read(pages.privacy, /<h1>GymCoach Privacy Policy<\/h1>/i),
      read(pages.terms, /<h1>GymCoach Terms and Subscription Information<\/h1>/i),
      read(pages.deletion, /<h1>Delete your GymCoach account and data<\/h1>/i),
    ]).then(([privacy, terms, deletion]) => {
      clearTimeout(timeout);
      if (active) { setPublished({ privacy, terms, deletion }); setChecked(true); }
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [visible]);
  return { ...(Platform.OS === 'web' ? pages : published), checking: Platform.OS !== 'web' && visible && !checked };
}
