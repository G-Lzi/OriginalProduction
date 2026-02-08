type Activity = {
  icon: string;
  text: string;
  time: string;
  order_id: number;
};

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  return (
    <ul className="space-y-3">
      {activities.map((a, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center text-base">{a.icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-700">{a.text}</p>
            <p className="text-[10px] text-gray-500">{a.time}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
