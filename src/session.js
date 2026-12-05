// Sessão de estudo (sem autenticação real): vale só até fechar a aba.
export const SESS_KEY = 'emet.sess';

export function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESS_KEY) || 'null');
  } catch {
    return null;
  }
}
