import { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Renderiza no <body>: modais precisam ficar acima de tudo (barra lateral, avisos, decoração animada). */
const Portal = ({ children }: { children: ReactNode }) =>
  typeof document === 'undefined' ? null : createPortal(children, document.body);

export default Portal;
