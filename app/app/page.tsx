import { InfoBox, PageHeader, StatusLabel, Table, TableCell, TableStateRow } from "@kejar-pixels/react";
import data from "../generated/site-data.json";
import { stageTone } from "../components/stage";
import type { SiteData, SpecRow } from "../data/types";

const site = data as SiteData;

export default function SpecList() {
  const { specs } = site;
  return (
    <main className="page" data-width="wide">
      <div className="page-body">
        <PageHeader title="Spesifikasi" subtitle={`${specs.length} spesifikasi`} />

        {site.source === "fixtures" && (
          <div className="page-section">
            <InfoBox title="Data contoh" tone="blue">
              Halaman ini menampilkan spesifikasi contoh dari <code>app/fixtures/</code>, bukan dari{" "}
              <code>content/</code>.
            </InfoBox>
          </div>
        )}

        <div className="page-section">
          <Table caption="Daftar spesifikasi" lines="rows">
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Judul</th>
                <th scope="col">Status</th>
                <th scope="col">Pemilik</th>
              </tr>
            </thead>
            <tbody>
              {specs.length === 0 ? (
                <TableStateRow columns={4} state="empty" message="Belum ada spesifikasi. Spesifikasi yang ditulis dengan /to-spec muncul di sini." />
              ) : (
                specs.map((spec) => <Row key={spec.folder} spec={spec} />)
              )}
            </tbody>
          </Table>
        </div>

        <p className="site-foot">
          Data dibaca {formatTime(site.builtAt)} dari {site.source === "content" ? "content/" : "app/fixtures/"}.
        </p>
      </div>
    </main>
  );
}

function Row({ spec }: { spec: SpecRow }) {
  const problem = spec.problems[0];
  return (
    <tr>
      <TableCell kind="identifier">{spec.number ?? "—"}</TableCell>
      <th scope="row">
        {spec.title}
        {problem && (
          <span className="cell-detail">
            Frontmatter bermasalah: {problem}
            {spec.problems.length > 1 && ` (+${spec.problems.length - 1} lagi)`}
          </span>
        )}
      </th>
      <TableCell kind="status">
        {problem && !spec.status ? (
          <StatusLabel tone="danger" size="small">Bermasalah</StatusLabel>
        ) : spec.status ? (
          <StatusLabel tone={problem ? "danger" : stageTone(spec.status)} size="small">{spec.status}</StatusLabel>
        ) : null}
      </TableCell>
      <TableCell>{spec.owner ?? "—"}</TableCell>
    </tr>
  );
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso)) + " WIB";
}
