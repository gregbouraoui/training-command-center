import FuelLine from "@/components/workouts/FuelLine";
import WeatherChips from "@/components/weather/WeatherChips";

export default function ConditionsInline({ entry, loading, workout }) {
  return (
    <div className="space-y-1.5">
      <WeatherChips
        conditions={entry?.conditions}
        status={entry?.status}
        message={entry?.message}
        loading={loading}
      />
      <FuelLine workout={workout} feelsLike={entry?.conditions?.summary?.apparent} />
    </div>
  );
}