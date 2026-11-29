export const MALE_SOURCE: string;
export const MALE_ROOM_FILE: string;
export const MALE_SIDE_LOCK_NOTE: string;
export function maleSideLock(src?: string, dst?: string): Promise<{ file: string; armpits: number[]; vertices: number; changed: number }>;
export function readMale(doc: import('@gltf-transform/core').Document): {
  mesh: import('@gltf-transform/core').Mesh; prim: import('@gltf-transform/core').Primitive; n: number; rest: Float64Array; index: ArrayLike<number>;
  joints: ArrayLike<number>; W: import('@gltf-transform/core').Accessor; isArm: Uint8Array; shapes: (import('@gltf-transform/core').Accessor | null)[];
  midX: number; elbows: number[][];
};
