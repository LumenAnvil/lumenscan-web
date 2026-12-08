// Renders a contract's embedded metadata, below its interface. Mirrors the
// CLI's "Meta" section: the environment interface version, then the declared
// key/value entries as a table.

import { isEmptyMeta, type Meta } from "./meta";

export function MetaView({ meta }: { meta: Meta }) {
  if (isEmptyMeta(meta)) return null;

  const count = meta.entries.length + (meta.interfaceVersion ? 1 : 0);

  return (
    <section className="section">
      <h2>
        Meta <span className="count">{count}</span>
      </h2>
      <div className="card">
        {meta.interfaceVersion && (
          <p className="doc">
            env interface version: protocol {meta.interfaceVersion.protocol},
            pre-release {meta.interfaceVersion.preRelease}
          </p>
        )}
        {meta.entries.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {meta.entries.map((entry) => (
                <tr key={entry.key}>
                  <td>
                    <code>{entry.key}</code>
                  </td>
                  <td>
                    <code>{entry.value}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
