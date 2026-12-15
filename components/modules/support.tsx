"use client";
import { useSuperadmin, Panel, Table } from "../shell";
export default function Support() {
  const { data, update } = useSuperadmin();
  return (
    <Panel title="Support queue">
      <Table head={["Pharmacy", "Request", "Status", "Action"]}>
        {data.tickets.map((t) => (
          <tr key={t.id}>
            <td>{data.stores.find((s) => s.id === t.storeId)?.name}</td>
            <th>
              {t.subject}
              <small>{t.message}</small>
            </th>
            <td>{t.status}</td>
            <td>
              <button
                className="quiet"
                onClick={() =>
                  update(
                    (d) => ({
                      ...d,
                      tickets: d.tickets.map((row) =>
                        row.id === t.id
                          ? {
                              ...row,
                              status:
                                row.status === "Open" ? "Resolved" : "Open",
                            }
                          : row,
                      ),
                    }),
                    "Support request updated.",
                  )
                }
              >
                {t.status === "Open" ? "Mark resolved" : "Reopen"}
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}
