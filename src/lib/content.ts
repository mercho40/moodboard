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
	body: string;
	href?: string;
	linkLabel?: string;
}

export const projects: Project[] = [
	{
		slug: 'c3po',
		year: '2026',
		title: 'C3PO',
		body: 'Una capa de “cuerpo” para modelos de lenguaje: Claude razona en lenguaje natural y controla un humanoide Unitree G1 real, con unas 20 habilidades físicas (caminar, girar, gesticular). Empezó como proyecto del colegio; el robot llegó a ORT en julio de 2026.',
		href: 'https://github.com/mercho40/C3PO',
		linkLabel: 'github.com/mercho40/C3PO'
	},
	{
		slug: 'restoman',
		year: '2026',
		title: 'RestoMan',
		body: 'SaaS para restaurantes: pedidos por QR desde la mesa, pantalla de cocina en tiempo real, stock que se descuenta solo con las recetas y pagos con Mercado Pago. Lo hice solo y se está usando en un restaurante real.',
		href: 'https://www.restoman.app',
		linkLabel: 'restoman.app'
	},
	{
		slug: 'lendy',
		year: '2026',
		title: 'Lendy',
		body: 'Seis agentes de IA manejan un préstamo de punta a punta por WhatsApp: verificación por voz, referencias, evaluación, desembolso y cobranza. Pensado para las ~1.000 millones de personas que los bancos no ven. En equipo de 4.',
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
	summary:
		'IceWalk planifica caminatas para buscar hielo en Marte: estima qué tan probable es encontrar hielo al alcance de cada instrumento y recomienda cuál llevar. Después arma una ruta segura para dos astronautas con las reglas de la NASA y la recalcula con cada medición.',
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
	'Unitree G1 3D: modelo oficial de unitree_ros (BSD-3-Clause, © Unitree Robotics)',
	'Textura de Marte: Solar System Scope (CC BY 4.0)'
];
