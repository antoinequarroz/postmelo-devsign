import { Badge } from "@/components/bits";
import { ThemePicker } from "@/components/theme-picker";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Réglages" };

const LINKS = [
  { name: "Compte PostMelo", what: "Connexion unique et membres de l'équipe" },
  { name: "TickUp", what: "Lier un cadre à un ticket, suivre l'avancement" },
  { name: "StickUp", what: "Envoyer un cadre sur un tableau blanc" },
  { name: "Cairn", what: "Ranger les exports dans le coffre" },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Réglages" subtitle="L'apparence de DevSign et ses liens avec la suite" />
      <div className="flex max-w-[720px] flex-col gap-4 px-7 py-6 max-md:px-4">
        <Card className="flex items-center gap-4 max-sm:flex-col max-sm:items-start">
          <div className="min-w-0 flex-1">
            <h2 className="text-[14px] font-medium">Thème</h2>
            <p className="mt-0.5 text-[13px] text-ink-3">Auto suit le réglage de ton appareil.</p>
          </div>
          <ThemePicker />
        </Card>
        <Card>
          <h2 className="text-[14px] font-medium">Liens avec la suite</h2>
          <p className="mt-0.5 text-[13px] text-ink-3">Ils s&apos;activeront quand DevSign aura son serveur.</p>
          <ul className="mt-3">
            {LINKS.map((l) => (
              <li key={l.name} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px]">{l.name}</p>
                  <p className="truncate text-[11.5px] text-ink-3">{l.what}</p>
                </div>
                <Badge tone="warn">À brancher</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
