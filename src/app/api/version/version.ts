// Version servie (#59) : permet de vérifier après un déploiement que le bon commit tourne.
type Env = Record<string, string | undefined>;

export function versionDe(env: Env = process.env): { commit: string } {
  const commit = env.COMMIT_SHA?.trim();
  return { commit: commit && /^[0-9a-f]{7,40}$/i.test(commit) ? commit.toLowerCase() : "inconnu" };
}
