// Todo el texto del sitio vive acá, para editarlo sin tocar componentes.

export const site = {
	name: 'Simon Mersich',
	tagline: 'construyo cosas que piensan',
	meta: '17 años · Buenos Aires · ORT Belgrano',
	email: 'simon@mersich.net',
	links: [
		{ label: 'GitHub', href: 'https://github.com/mercho40' },
		{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/simon-mersich' },
		{ label: 'Blog', href: 'https://simon.mersich.net' }
	]
};

/** Lo que muestra la pantalla de la Apple II. */
export const screenList = ['C3PO', 'ICEWALK', 'RESTOMAN', 'LENDY', 'OIA'] as const;

export interface Project {
	slug: string;
	year: string;
	title: string;
	kicker: string;
	body: string;
	stack: string;
	href?: string;
	linkLabel?: string;
}

export const projects: Project[] = [
	{
		slug: 'c3po',
		year: '2026',
		title: 'C3PO',
		kicker: 'un cuerpo para Claude',
		body: 'Una capa de “cuerpo” para modelos de lenguaje: Claude razona en lenguaje natural y controla un humanoide Unitree G1 real, con unas 20 habilidades físicas (caminar, girar, gesticular). Empezó como proyecto del colegio; el robot llegó a ORT en julio de 2026.',
		stack: 'TS · PYTHON · MCP · ISAAC SIM · CYCLONEDDS',
		href: 'https://github.com/mercho40/C3PO',
		linkLabel: 'github.com/mercho40/C3PO'
	},
	{
		slug: 'restoman',
		year: '2026',
		title: 'RestoMan',
		kicker: 'restaurantes sin papel',
		body: 'SaaS para restaurantes: pedidos por QR desde la mesa, pantalla de cocina en tiempo real, stock que se descuenta solo con las recetas y pagos con Mercado Pago. Lo hice solo y se está usando en un restaurante real.',
		stack: 'NEXT.JS · BUN · POSTGRES · REDIS',
		href: 'https://www.restoman.app',
		linkLabel: 'restoman.app'
	},
	{
		slug: 'lendy',
		year: '2026',
		title: 'Lendy',
		kicker: 'hackathon de Anthropic',
		body: 'Seis agentes de IA manejan un préstamo de punta a punta por WhatsApp: verificación por voz, referencias, evaluación, desembolso y cobranza. Pensado para las ~1.000 millones de personas que los bancos no ven. En equipo de 4.',
		stack: 'SVELTEKIT · CLAUDE · ELEVENLABS',
		href: 'https://lendy-nu.vercel.app',
		linkLabel: 'lendy-nu.vercel.app'
	}
];

export const receipt = [
	['OIA', 'finalista nacional 2025 y 2026'],
	['HTTP-CPP', 'servidor HTTP desde cero en C++'],
	['CS50x', 'Harvard, 2024'],
	['PRESENTE', 'asistencia con reconocimiento facial']
] as const;

export const icewalk = {
	title: 'IceWalk',
	question: '¿vale la pena la caminata? y con qué instrumento.',
	body: 'Las herramientas para EVAs en Marte le dicen a la tripulación por dónde caminar. IceWalk les dice si la caminata vale la pena: estima la probabilidad de encontrar hielo al alcance de cada instrumento, recomienda cuál llevar, planifica un recorrido seguro para dos personas con las restricciones de la NASA y vuelve a planificar después de cada medición.',
	facts: [
		['SITIO', 'S1094b · Amazonis Planitia, Marte'],
		['COORD', '35.11°N · 189.83°E'],
		['EQUIPO', 'Darionautas · Buenos Aires'],
		['STACK', 'Next.js · CesiumJS · FastAPI · procesos gaussianos']
	],
	card: [
		{ tool: 'TALADRO 1 m', status: 'NO_GO', pct: '6%', tone: 'mars' },
		{ tool: 'RADAR 3 m', status: 'CONDITIONAL', pct: '52%', tone: 'amber' },
		{ tool: 'GPR 10 m', status: 'GO', pct: '97%', tone: 'sky' }
	]
} as const;

export const about = {
	paragraphs: [
		'Programo desde los 10 años y lo que más me gusta es entender cada capa: desde sockets crudos en C++ hasta sistemas de varios agentes sobre modelos de lenguaje.',
		'Estoy terminando el secundario en la Escuela Técnica ORT (Bachiller en Informática, orientación TIC), con promedio 9,04 y en el 7% más alto de mi año. Egreso en diciembre de 2026.',
		'Fuera de la pantalla: capitán del equipo de natación del colegio, cinturón negro (1er dan) de taekwondo y fútbol con amigos.'
	],
	facts: [
		['OIA', 'finalista nacional, nivel 3'],
		['NASA SPACE APPS', 'etapa global 2026'],
		['CS50x', 'Harvard, 2024'],
		['INGLÉS', 'Cambridge C1 Advanced']
	]
} as const;

export const credits = [
	'Agujero negro y Tierra: ejemplos de vgpu (MIT, © Vercel)',
	'Apple II 3D: “Apple II Computer” de dark_igorek en Sketchfab (CC BY 4.0)',
	'Foto del Unitree G1: Sayanesy, Wikimedia Commons (CC0)',
	'S1094b: HiRISE, NASA/JPL-Caltech/UArizona'
];
