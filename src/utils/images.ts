// Resolve stored seed paths through Vite so production uses hashed asset URLs.
const images = import.meta.glob('../assets/images/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function resolveVacancyImage(path: string): string {
  const key = path.startsWith('/src/assets/images/')
    ? path.replace('/src/assets/images/', '../assets/images/')
    : path;
  return images[key] ?? path;
}
