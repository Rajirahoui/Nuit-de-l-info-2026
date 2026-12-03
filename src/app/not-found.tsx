import { Bungee } from "next/font/google";
import Link from "next/link";
import { Machine404 } from "./machine-404";

const bungee = Bungee({ weight: "400", subsets: ["latin"] });

/** 404 « Rien ne va plus » : une machine à sous qui tombe toujours sur 4 · 0 · 4 (easter egg casino, #35). */
export default function PageIntrouvable() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#1A1030] bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:24px_24px] px-6 py-16 text-[#EFE8FF]">
      <div className="flex w-full max-w-[440px] flex-col gap-12">
        <div className="flex flex-col gap-5">
          <p className="m-0 text-sm font-bold uppercase tracking-[0.16em] text-[#FFD23F]">Erreur 404 · Table fermée</p>
          <h1 className={`${bungee.className} m-0 text-[44px] leading-none text-[#FFF7E6] sm:text-[56px]`}>Rien ne va plus</h1>
          <p className="m-0 text-lg leading-relaxed text-[#D9CFF2]">
            La bille est sortie de la roulette, et cette page avec. Vous avez misé sur une adresse qui n&apos;existe pas.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/"
              className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#FFD23F] px-7 text-[17px] font-bold text-[#1A1030] no-underline shadow-[0_6px_0_#B8901F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD23F]"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
              Retour à la table
            </Link>
            <p className="m-0 text-[15px] text-[#B9AEDB]">Vos coins sont en sécurité.</p>
          </div>
        </div>
        <Machine404 police={bungee.className} />
      </div>
    </main>
  );
}
