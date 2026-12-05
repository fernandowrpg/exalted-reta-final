import { MODULO } from "./config.mjs";

/* Dados do Dice So Nice nas cores de KULT: osso sobre vazio, com aresta e filete cor de sangue. */
export function registrarDados() {
	Hooks.once("diceSoNiceReady", (dice3d) => {
		dice3d.addSystem({ id: MODULO, name: "Reta Final (Kult)" }, "preferred");
		dice3d.addColorset({
			name: "reta-final-kult",
			description: "Reta Final (Kult)",
			category: "Exalted: Reta Final",
			foreground: "#efe6d6",
			background: ["#0b0908", "#1d1714", "#2a211c"],
			outline: "#a3281a",
			edge: "#5b1f12",
			texture: "none",
			material: "metal",
			font: "IM Fell English SC",
			fontScale: { d10: 1.1 }
		}, "default");
		const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
		dice3d.addDicePreset({ type: "d10", labels, system: MODULO, colorset: "reta-final-kult", font: "IM Fell English SC" });
	});
}
