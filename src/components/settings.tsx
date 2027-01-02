// Impostazioni, shown in a panel over the current page.
import { stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { getLanguage } from "@/lib/settings";
import { ImportWizard, LanguageControl } from "./import-wizard";
import { buttonClass } from "./ui";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function dbInfo(): Promise<{ path: string; size: string | null }> {
  const path = resolve(join(process.env.DATA_DIR ?? "./data", "tvtracker.db"));
  try {
    const s = await stat(path);
    return { path, size: formatBytes(s.size) };
  } catch {
    return { path, size: null };
  }
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="gap-x-12 [&+&]:mt-12 lg:grid lg:grid-cols-[16rem_1fr]">
      <div className="mb-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-1 text-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export async function Settings() {
  const db = await dbInfo();
  const language = getLanguage();

  return (
    <>
      <Section
        title="Importa da TV Time"
        description="Carica lo ZIP dell'export GDPR: la tua cronologia entra qui, per sempre."
      >
        <ImportWizard />
      </Section>

      <Section
        title="Lingua dei metadati"
        description="Titoli e trame vengono richiesti a TMDB in questa lingua."
      >
        <LanguageControl initial={language} />
      </Section>

      <Section title="Database" description="Tutto vive in un unico file SQLite sul tuo disco.">
        <dl className="space-y-3">
          <div>
            <dt className="text-sm text-muted">Percorso</dt>
            <dd className="break-all">{db.path}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Dimensione</dt>
            <dd>{db.size ?? "non ancora creato"}</dd>
          </div>
        </dl>
      </Section>

      <Section
        title="Esporta i tuoi dati"
        description="Un file JSON con libreria, visioni, valutazioni e impostazioni. I tuoi dati restano tuoi."
      >
        <a
          href="/api/export"
          download="visto-export.json"
          className={buttonClass("secondary")}
        >
          Scarica visto-export.json
        </a>
      </Section>
    </>
  );
}
