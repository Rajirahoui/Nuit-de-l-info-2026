// Préférences d'accessibilité posées sur <html> avant le premier affichage (#34).
// Le serveur ne connaît pas les choix du visiteur (ils sont dans son navigateur) : sans ce script, une page
// rechargée s'affiche d'abord avec les réglages par défaut, puis saute au contraste ou à la taille choisis.
// Technique du guide Next « Preventing flash before hydration » : un script en ligne dans <head>, lu pendant
// l'analyse du HTML, donc avant que la page ne soit peinte. Le panneau garde la main ensuite (panneau.tsx).

/**
 * Texte du script : une constante, sans aucune donnée insérée. Il refait, en JavaScript d'avant ES2015 et sans
 * import, ce que font `lirePrefs` puis `attributsA11y` (preferences.ts) ; le test les compare cas par cas.
 * Stockage bloqué ou contenu abîmé : il ne fait rien, la page garde les réglages par défaut.
 */
export const SCRIPT_PREFS_A11Y =
  '(function(){try{var p=JSON.parse(localStorage.getItem("musee-a11y"));if(!p||typeof p!=="object")return;' +
  'var h=document.documentElement;' +
  'if(p.taille==="grande"||p.taille==="tres-grande")h.setAttribute("data-a11y-taille",p.taille);' +
  'if(p.espacement===true)h.setAttribute("data-a11y-espacement","oui");' +
  'if(p.contraste===true)h.setAttribute("data-a11y-contraste","oui");' +
  'if(p.epure===true)h.setAttribute("data-a11y-epure","oui")}catch(e){}})()';
