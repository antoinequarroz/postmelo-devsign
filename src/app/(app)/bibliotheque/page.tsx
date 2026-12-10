import { ProductDot } from "@/components/bits";
import { Card, PageHeader } from "@/components/ui";
import { PRODUCTS, TOKENS } from "@/lib/suite";

export const metadata = { title: "Bibliothèque" };

/** A colour of the catalogue. The value is data shown to the designer, not a colour of this app. */
function Swatch({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="size-5 rounded-md ring-1 ring-line-strong" style={{ background: value }} />
      <span className="font-mono text-[12px] text-ink-2">{value}</span>
    </span>
  );
}

export default function LibraryPage() {
  return (
    <>
      <PageHeader title="Bibliothèque" subtitle="Ce que toutes les apps de la suite partagent, prêt à poser dans tes maquettes" />
      <div className="grid gap-4 px-7 py-6 max-md:px-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="font-display text-[22px] leading-none">Accents des produits</h2>
          <p className="mt-1.5 text-[13px] text-ink-3">Une teinte par produit, en clair et en sombre. Tout le reste est identique.</p>
          <table className="mt-4 w-full text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[11.5px] text-ink-3">
                <th className="py-2 font-medium">Produit</th>
                <th className="py-2 font-medium">Jour</th>
                <th className="py-2 font-medium">Nuit</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.slug} className="border-b border-line last:border-0">
                  <td className="py-2">
                    <span className="flex items-center gap-2">
                      <ProductDot color={p.day} />
                      <span className={p.slug === "devsign" ? "font-medium" : undefined}>{p.name}</span>
                      <span className="text-[11.5px] text-ink-3 max-sm:hidden">{p.role}</span>
                    </span>
                  </td>
                  <td className="py-2">
                    <Swatch value={p.day} />
                  </td>
                  <td className="py-2">
                    <Swatch value={p.night} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="font-display text-[22px] leading-none">Jetons partagés</h2>
            <p className="mt-1.5 text-[13px] text-ink-3">Fonds, encres et états, valeurs de jour.</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {TOKENS.map((t) => (
                <li key={t.name} className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px]">{t.name}</span>
                  <Swatch value={t.value} />
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-display text-[22px] leading-none">Typographie</h2>
            <div className="mt-4 flex flex-col gap-3">
              <p className="font-display text-[28px] leading-none">Instrument Serif, pour les titres</p>
              <p className="text-[14px]">Geist, pour toute l&apos;interface</p>
              <p className="font-mono text-[13px] text-ink-2">Geist Mono, pour le code et les raccourcis</p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
