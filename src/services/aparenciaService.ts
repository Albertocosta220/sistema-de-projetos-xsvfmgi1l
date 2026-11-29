// Fachada da aparência SIGEF-ME — a implementação vive em aparenciaCore.ts
// (12 temas + fonte/densidade/largura/extensão; localStorage 'sigef-aparencia').
export type { Aparencia, Densidade, TemaId, Paleta } from '@/services/aparenciaCore'
export {
  LARGURAS,
  TEMAS,
  aplicarAparencia,
  aplicarAparenciaSemSalvar,
  carregarAparencia,
  normalizarAparencia,
  restaurarPadrao,
  salvarAparencia,
} from '@/services/aparenciaCore'
