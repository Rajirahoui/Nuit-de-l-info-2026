import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chercher } from "./inventions";
import photos from "./photos.json";

type Photo = { fichier: string; largeur: number; hauteur: number; auteur: string; licence: string; source: string };
const PHOTOS = photos as Record<string, Photo>;

// Les noms de licence Creative Commons restent tels quels ; le domaine public s'affiche en français (#126).
const LICENCES = ["CC0", "CC BY 2.0", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 4.0", "Domaine public"];
const IDS = new Set(chercher({}).map((i) => i.id));
const chemin = (fichier: string) => join(process.cwd(), "public", fichier);

/** Largeur et hauteur lues dans l'en-tête JPEG (marqueur SOF). */
function dimensionsJpeg(octets: Buffer): { largeur: number; hauteur: number } {
  let i = 2;
  while (i < octets.length) {
    const marqueur = octets[i + 1];
    const longueur = octets.readUInt16BE(i + 2);
    if (marqueur >= 0xc0 && marqueur <= 0xc3) return { hauteur: octets.readUInt16BE(i + 5), largeur: octets.readUInt16BE(i + 7) };
    i += 2 + longueur;
  }
  throw new Error("JPEG sans dimensions");
}

describe("photos des inventions (#82)", () => {
  it("couvre toutes les inventions sauf les deux Mythiques, qui seraient des logos", () => {
    const sansPhoto = [...IDS].filter((id) => !PHOTOS[id]).sort();
    expect(sansPhoto).toEqual(["cgi", "claude"]);
  });

  it("n'a que des clés qui sont des inventions du musée", () => {
    for (const id of Object.keys(PHOTOS)) expect(IDS.has(id), id).toBe(true);
  });

  it("a des crédits complets et une licence libre autorisée, source sur Wikimedia Commons", () => {
    for (const [id, p] of Object.entries(PHOTOS)) {
      expect(p.fichier, id).toBe(`/musee3d/photos/${id}.jpg`);
      expect(p.auteur.trim().length, id).toBeGreaterThan(1);
      expect(LICENCES, id).toContain(p.licence);
      expect(p.source, id).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });

  it("a chaque fichier en JPEG de 400 ko et 1600 px au plus", () => {
    for (const [id, p] of Object.entries(PHOTOS)) {
      expect(existsSync(chemin(p.fichier)), id).toBe(true);
      expect(statSync(chemin(p.fichier)).size, id).toBeLessThanOrEqual(400 * 1024);
      const octets = readFileSync(chemin(p.fichier));
      expect(octets.readUInt16BE(0), id).toBe(0xffd8);
      const { largeur, hauteur } = dimensionsJpeg(octets);
      expect(Math.max(largeur, hauteur), id).toBeLessThanOrEqual(1600);
    }
  });

  it("affiche « Domaine public » en français, jamais « Public Domain » (#126)", () => {
    const licences = Object.values(PHOTOS).map((p) => p.licence);
    expect(licences).not.toContain("Public Domain");
    expect(licences.filter((l) => l === "Domaine public")).toHaveLength(8);
  });

  it("donne la largeur et la hauteur réelles de chaque fichier (la page réserve la place de l'image)", () => {
    for (const [id, p] of Object.entries(PHOTOS)) {
      expect({ largeur: p.largeur, hauteur: p.hauteur }, id).toEqual(dimensionsJpeg(readFileSync(chemin(p.fichier))));
    }
  });
});
