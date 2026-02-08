export function PlaceholderView({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <p className="text-2xl font-bold text-gray-400">🚧 {title}</p>
      <p className="text-sm text-gray-500">Cette section sera disponible prochainement</p>
    </div>
  );
}
