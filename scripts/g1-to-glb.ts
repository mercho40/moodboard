// Convierte el URDF oficial del Unitree G1 (unitree_ros, BSD-3) en un GLB con la
// jerarquía de articulaciones, para poder mover los brazos en la página.
// Uso: bun scripts/g1-to-glb.ts <carpeta con g1_29dof_rev_1_0.urdf y meshes/> <salida.glb>
// Después: bunx gltf-transform simplify / meshopt (ver README).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Document, NodeIO, type Node } from '@gltf-transform/core';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) throw new Error('uso: bun scripts/g1-to-glb.ts <dir> <out.glb>');
const urdf = readFileSync(join(dir, 'g1_29dof_rev_1_0.urdf'), 'utf8');

const attr = (s: string, tag: string, name: string) => s.match(new RegExp(`<${tag}[^>]*\\b${name}="([^"]*)"`))?.[1];
const nums = (s?: string) => (s ?? '0 0 0').trim().split(/\s+/).map(Number);

const links = [...urdf.matchAll(/<link name="([^"]+)">([\s\S]*?)<\/link>/g)].map(([, name, body]) => {
	const visual = body.match(/<visual>([\s\S]*?)<\/visual>/)?.[1];
	return {
		name,
		mesh: visual && attr(visual, 'mesh', 'filename'),
		xyz: nums(visual && attr(visual, 'origin', 'xyz')),
		rpy: nums(visual && attr(visual, 'origin', 'rpy')),
		material: (visual && attr(visual, 'material', 'name')) ?? 'white'
	};
});
const joints = [...urdf.matchAll(/<joint name="([^"]+)" type="([^"]+)"[^>]*>([\s\S]*?)<\/joint>/g)].map(([, name, type, body]) => ({
	name,
	type,
	parent: attr(body, 'parent', 'link')!,
	child: attr(body, 'child', 'link')!,
	xyz: nums(attr(body, 'origin', 'xyz')),
	rpy: nums(attr(body, 'origin', 'rpy')),
	axis: nums(attr(body, 'axis', 'xyz') ?? '1 0 0')
}));

// URDF rpy = rotaciones fijas X, Y, Z → Euler de three en orden ZYX.
const quat = ([r, p, y]: number[]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r, p, y, 'ZYX')).toArray() as [number, number, number, number];

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('G1');
const mats = {
	white: doc.createMaterial('g1_white').setBaseColorFactor([0.78, 0.79, 0.8, 1]).setMetallicFactor(0.1).setRoughnessFactor(0.45),
	dark: doc.createMaterial('g1_dark').setBaseColorFactor([0.06, 0.065, 0.07, 1]).setMetallicFactor(0.3).setRoughnessFactor(0.35)
};
const stl = new STLLoader();
const linkNodes = new Map<string, Node>();

for (const l of links) {
	const node = doc.createNode(l.name);
	linkNodes.set(l.name, node);
	if (!l.mesh) continue;
	const raw = readFileSync(join(dir, l.mesh));
	let g = stl.parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
	g.deleteAttribute('normal');
	// Sin normales: así simplify puede soldar vértices. Las normales se calculan al cargar.
	g = mergeVertices(g, 1e-5);
	const pos = g.getAttribute('position').array as Float32Array;
	const idx = g.getIndex()!.array;
	const prim = doc
		.createPrimitive()
		.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer))
		.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer))
		.setMaterial(mats[l.material as keyof typeof mats] ?? mats.white);
	const visual = doc.createNode(l.name + '_visual').setMesh(doc.createMesh(l.name).addPrimitive(prim));
	visual.setTranslation(l.xyz as [number, number, number]).setRotation(quat(l.rpy));
	node.addChild(visual);
}

const children = new Set<string>();
for (const j of joints) {
	children.add(j.child);
	const jn = doc
		.createNode(j.name)
		.setTranslation(j.xyz as [number, number, number])
		.setRotation(quat(j.rpy))
		.setExtras({ axis: j.axis, type: j.type });
	jn.addChild(linkNodes.get(j.child)!);
	linkNodes.get(j.parent)!.addChild(jn);
}

// Raíz: URDF es Z-arriba; glTF es Y-arriba.
const root = doc.createNode('g1').setRotation(quat([-Math.PI / 2, 0, 0]));
for (const l of links) if (!children.has(l.name)) root.addChild(linkNodes.get(l.name)!);
scene.addChild(root);

await new NodeIO().write(out, doc);
console.log('ok', out);
