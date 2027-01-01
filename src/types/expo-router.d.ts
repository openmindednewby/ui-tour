declare module 'expo-router' {
  export function useRouter(): { push: (href: string) => void; setParams: (params: Record<string, string | undefined>) => void };
  export function useGlobalSearchParams(): Record<string, string | string[] | undefined>;
}
