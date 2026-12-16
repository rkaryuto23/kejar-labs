// Theme: follows the system setting until someone uses the Tema gelap switch, which is then
// remembered in this browser. Dark is data-theme="dark" on <html>, as Pixels expects.

export const THEME_KEY = "kejar-lab:tema";

/** Runs in <head> before the page paints, so a dark page never flashes light. Kept tiny and ES5. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=t?t==="gelap":matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;
