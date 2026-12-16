import { getPath, navigate, useRoute } from "../router";

export function usePathname() {
  return useRoute().split("?")[0];
}
export function useSearchParams() {
  return new URLSearchParams(useRoute().split("?")[1] ?? "");
}
export function useRouter() {
  return { push: navigate, replace: (p: string) => navigate(p, { replace: true }), refresh() {}, back: () => history.back(), prefetch() {} };
}
export function useParams() {
  return {};
}
export function redirect(path: string): never {
  navigate(path);
  throw new DemoRedirect(path);
}
export function notFound(): never {
  throw new DemoRedirect(getPath());
}
export class DemoRedirect extends Error {}
