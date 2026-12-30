const ROOT = `${import.meta.env.BASE_URL}assets/detective/`
export const faceUrl = (id: string) => `${ROOT}people/${id}.webp`
export const objectUrl = (id: string) => `${ROOT}objects/${id}.webp`
export const roomUrl = (id: string) => `${ROOT}rooms/${id}.webp`
export const textureUrl = (id: string) => `${ROOT}textures/${id}.webp`
