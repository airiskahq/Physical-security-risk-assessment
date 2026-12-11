import { standoffRows } from "@/lib/schema";
import type { UnitSystem } from "@/lib/units";

export function StandoffTable({ units = "imperial" }: { units?: UnitSystem }) {
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr><th>Threat</th><th className="num">TNT equivalent</th><th className="num">Building evacuation</th><th className="num">Outdoor evacuation</th></tr>
        </thead>
        <tbody>
          {standoffRows(units).map((r) => (
            <tr key={r[0]}><td>{r[0]}</td><td className="num mono">{r[1]}</td><td className="num mono">{r[2]}</td><td className="num mono">{r[3]}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
