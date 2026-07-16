/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	darkMode: 'class',
	theme: {
		extend: {
			keyframes: {
				marquee: {
					from: { transform: "translateX(0)" },
					to: { transform: "translateX(-100%)" },
				},
				"marquee-vertical": {
					from: { transform: "translateY(0)" },
					to: { transform: "translateY(-100%)" },
				},
			},
			animation: {
				marquee: "marquee var(--duration, 40s) linear infinite",
				"marquee-vertical": "marquee-vertical var(--duration, 40s) linear infinite",
			},
		},
	},
	plugins: [],
}
