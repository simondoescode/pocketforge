/// <reference types="vite/client" />
declare module '*?raw' { const s: string; export default s; }
interface ImportMetaEnv { readonly VITE_SINGLE?: string; readonly VITE_FORGE?: string }
