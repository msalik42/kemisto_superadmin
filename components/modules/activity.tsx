"use client";
import { useSuperadmin, Panel, Empty } from "../shell";
import { stamp } from "../../lib/data";
export default function Activity() {
  const { data } = useSuperadmin();
  return (
    <Panel title="Recent pharmacy activity">
      {!data.activity.length && (
        <Empty>No pharmacy activity has been recorded.</Empty>
      )}
      <ul className="activity-list">
        {data.activity.map((a) => (
          <li key={a.id}>
            <span>
              {data.stores.find((s) => s.id === a.storeId)?.name}
              <small>{a.action}</small>
            </span>
            <time>{stamp(a.date)}</time>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
