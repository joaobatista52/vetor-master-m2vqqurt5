// Tipos para importação de assets não cobertos pelo vite-env.d.ts (que é protegido).
declare module '*.docx?url' {
  const src: string
  export default src
}
